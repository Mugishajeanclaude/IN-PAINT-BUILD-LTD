const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { normalizePhone, validateDeliveryAddress } = require('../utils/locations');

const ORDER_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];
const PAYMENT_METHODS = ['mobile money', 'bank transfer', 'card'];

function assertValidId(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid order identifier');
}

// Give reserved stock back (failed order creation, or a cancelled order).
async function restoreStock(orderItems) {
  for (const item of orderItems) {
    await Product.updateOne({ _id: item.product }, { $inc: { stockQty: item.quantity } });
    await Product.updateOne({ _id: item.product }, { $set: { inStock: true } });
  }
}

// Atomically take stock for every item. If any item cannot be fulfilled
// (e.g. another customer bought the last units first), roll back the rest.
async function reserveStock(orderItems, byId) {
  const reserved = [];
  for (const item of orderItems) {
    const product = byId.get(item.product.toString());
    const result = await Product.updateOne(
      { _id: item.product, status: 'active', inStock: true, stockQty: { $gte: item.quantity } },
      { $inc: { stockQty: -item.quantity } }
    );
    if (result.modifiedCount !== 1) {
      await restoreStock(reserved);
      throw new ApiError(400, `"${product.name}" is out of stock or does not have enough quantity available`);
    }
    reserved.push(item);
    if (product.stockQty === item.quantity) {
      await Product.updateOne({ _id: item.product, stockQty: 0 }, { $set: { inStock: false } });
    }
  }
  return reserved;
}

function customerIdOf(order) {
  const customer = order.customer;
  if (!customer) return '';
  return String(customer._id || customer.id || customer);
}

function assertCanAccess(req, order) {
  if (req.user.role !== 'admin' && customerIdOf(order) !== String(req.user._id)) {
    throw new ApiError(403, 'You do not have access to this order');
  }
}

const createOrder = asyncHandler(async (req, res) => {
  const { items, customer, paymentMethod } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Order must contain at least one item');
  }
  for (const item of items) {
    if (!mongoose.isValidObjectId(item?.productId)) {
      throw new ApiError(400, 'Each item must have a valid product');
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new ApiError(400, 'Each item quantity must be at least 1');
    }
  }

  const name = String(customer?.name || req.user.name || '').trim();
  if (name.length < 2) throw new ApiError(400, 'Customer name is required');
  const email = String(customer?.email || req.user.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, 'Valid customer email is required');
  }

  const phone = normalizePhone(customer?.phone || req.user.phone || '');
  if (!phone) {
    const message = 'Enter a valid phone number, e.g. +250 788 123 456';
    throw new ApiError(400, message, [{ field: 'phone', message }]);
  }

  const addressResult = validateDeliveryAddress(customer?.address);
  if (addressResult.error) {
    throw new ApiError(400, addressResult.error.message, [addressResult.error]);
  }
  const addr = addressResult.value;

  const details = {
    name,
    email,
    phone,
    address: addr.composed,
    province: addr.province,
    district: addr.district,
    sector: addr.sector,
    cell: addr.cell,
    street: addr.street,
    deliveryNotes: addr.deliveryNotes,
  };
  if (paymentMethod !== undefined && !PAYMENT_METHODS.includes(paymentMethod)) {
    throw new ApiError(400, 'Invalid payment method');
  }

  // Merge duplicate lines for the same product, then check availability.
  const quantities = new Map();
  for (const item of items) {
    const key = String(item.productId);
    quantities.set(key, (quantities.get(key) || 0) + item.quantity);
  }
  const entries = [...quantities.entries()].map(([productId, quantity]) => ({ productId, quantity }));

  // Prices and names always come from the database, never from the client.
  const productIds = entries.map((entry) => entry.productId);
  const products = await Product.find({ _id: { $in: productIds }, status: 'active' });
  const byId = new Map(products.map((p) => [p._id.toString(), p]));
  const missing = productIds.filter((id) => !byId.has(String(id)));
  if (missing.length > 0) {
    throw new ApiError(400, 'One or more products are unavailable');
  }
  for (const entry of entries) {
    const product = byId.get(entry.productId);
    if (!product.inStock || !(product.stockQty > 0)) {
      throw new ApiError(400, `"${product.name}" is out of stock`);
    }
    if (product.stockQty < entry.quantity) {
      throw new ApiError(400, `Only ${product.stockQty} left in stock for "${product.name}"`);
    }
  }

  const orderItems = entries.map((entry) => {
    const product = byId.get(entry.productId);
    return {
      product: product._id,
      name: product.name,
      priceRwf: product.priceRwf,
      quantity: entry.quantity,
    };
  });
  const totalRwf = orderItems.reduce((sum, item) => sum + item.priceRwf * item.quantity, 0);

  // Take the stock first; if storing the order fails, give it all back.
  const reserved = await reserveStock(orderItems, byId);
  let order;
  try {
    order = await Order.create({
      customer: req.user._id,
      items: orderItems,
      totalRwf,
      status: 'pending',
      details,
      paymentMethod: paymentMethod || 'mobile money',
    });
  } catch (err) {
    await restoreStock(reserved);
    throw err;
  }

  res.status(201).json({ order });
});

const listOrders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (req.user.role !== 'admin') {
    filter.customer = req.user._id;
    // Orders the customer deleted stay in admin history, hidden from them.
    filter.deletedByCustomer = { $ne: true };
  }
  if (status && ORDER_STATUSES.includes(status)) filter.status = status;

  const orders = await Order.find(filter)
    .populate('customer', 'name email')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ orders });
});

const getOrder = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const order = await Order.findById(req.params.id).populate('customer', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.deletedByCustomer && req.user.role !== 'admin') throw new ApiError(404, 'Order not found');
  assertCanAccess(req, order);
  res.json({ order });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const { status } = req.body || {};
  if (!ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid order status');
  }
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.deletedByCustomer && req.user.role !== 'admin') throw new ApiError(404, 'Order not found');
  if (req.user.role !== 'admin') {
    if (customerIdOf(order) !== String(req.user._id)) {
      throw new ApiError(403, 'You do not have access to this order');
    }
    if (status !== 'cancelled') throw new ApiError(400, 'Only pending orders can be cancelled by the customer');
    if (order.status !== 'pending') throw new ApiError(400, 'Only pending orders can be cancelled');
  }
  const previousStatus = order.status;
  order.status = status;
  await order.save();
  // Cancelling an order puts its stock back on the shelf (once only).
  if (status === 'cancelled' && previousStatus !== 'cancelled') {
    await restoreStock(order.items);
  }
  res.json({ order });
});

const deleteOrder = asyncHandler(async (req, res) => {
  assertValidId(req.params.id);
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.deletedByCustomer && req.user.role !== 'admin') throw new ApiError(404, 'Order not found');
  assertCanAccess(req, order);

  if (req.user.role === 'admin') {
    // Admin delete is permanent. Stock was taken when the order was placed;
    // give it back unless already cancelled (restored then) or completed.
    if (order.status === 'pending' || order.status === 'confirmed') {
      await restoreStock(order.items);
    }
    await order.deleteOne();
    return res.json({ message: 'Order deleted' });
  }

  // Customer delete only hides the order from the customer; admin history
  // is kept. A still-open order is cancelled (stock returned) as it is hidden.
  if (order.status === 'pending' || order.status === 'confirmed') {
    await restoreStock(order.items);
    order.status = 'cancelled';
  }
  order.deletedByCustomer = true;
  await order.save();
  res.json({ message: 'Order deleted' });
});

module.exports = { createOrder, listOrders, getOrder, updateOrderStatus, deleteOrder, ORDER_STATUSES };
