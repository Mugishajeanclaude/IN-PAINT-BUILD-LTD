const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const listProducts = asyncHandler(async (req, res) => {
  const { category, q, featured, inStock, page = 1, limit = 50, status } = req.query;
  const filter = {};
  if (status && status !== "all") filter.status = status;
  else if (!status) filter.status = "active";

  if (category && category !== "all") filter.category = category;
  if (featured === "true") filter.featured = true;
  if (inStock === "true") filter.inStock = true;
  if (q && String(q).trim()) {
    const pattern = new RegExp(escapeRegex(String(q).trim()), "i");
    filter.$or = [{ name: pattern }, { shortDescription: pattern }, { tags: pattern }];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ featured: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Product.countDocuments(filter),
  ]);

  res.json({ products, total, page: Number(page), pages: Math.ceil(total / Number(limit)) });
});

const getProduct = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  if (!slug) throw new ApiError(400, "Slug is required");

  const product = await Product.findOne({ slug });
  if (!product) throw new ApiError(404, "Product not found");

  if (product.status !== "active") throw new ApiError(410, "Product is no longer available");

  res.json({ product });
});

const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    category,
    description,
    shortDescription,
    priceRwf,
    compareAtPriceRwf,
    sku,
    barcode,
    tags,
    inStock,
    stockQty,
    unit,
    images,
    metaTitle,
    metaDescription,
    featured,
    status,
  } = req.body;

  if (!name) throw new ApiError(400, "Name is required");
  if (!slug) throw new ApiError(400, "Slug is required");
  if (!category) throw new ApiError(400, "Category is required");
  if (priceRwf == null || priceRwf < 0) throw new ApiError(400, "Price in RWF is required and must be >= 0");

  const parsedTags = Array.isArray(tags)
    ? tags
    : tags
      ? tags.toString().split(",").map((t) => t.trim()).filter(Boolean)
      : [];

  const product = await Product.create({
    name,
    slug,
    category,
    description,
    shortDescription,
    priceRwf,
    compareAtPriceRwf: compareAtPriceRwf || null,
    sku,
    barcode,
    tags: parsedTags,
    inStock: inStock === false ? false : true,
    stockQty: inStock === false ? 0 : (stockQty != null ? Number(stockQty) : 0),
    unit: unit || "piece",
    images: images || [],
    metaTitle: metaTitle || name,
    metaDescription: metaDescription || "",
    featured: featured === true,
    status: status || "active",
    createdBy: req.user?._id || null,
  });

  res.status(201).json({ product });
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id.match(/^[0-9a-fA-F]{24}$/)) throw new ApiError(400, "Invalid product identifier");

  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, "Product not found");

  const allowed = [
    "name",
    "slug",
    "category",
    "description",
    "shortDescription",
    "priceRwf",
    "compareAtPriceRwf",
    "sku",
    "barcode",
    "tags",
    "inStock",
    "stockQty",
    "unit",
    "images",
    "metaTitle",
    "metaDescription",
    "featured",
    "status",
  ];

  for (const key of Object.keys(req.body)) {
    if (allowed.includes(key)) product[key] = req.body[key];
  }

  await product.save();
  res.json({ product });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id.match(/^[0-9a-fA-F]{24}$/)) throw new ApiError(400, "Invalid product identifier");

  const product = await Product.findById(id);
  if (!product) throw new ApiError(404, "Product not found");

  await product.deleteOne();
  res.json({ message: "Product deleted" });
});

module.exports = { listProducts, getProduct, createProduct, updateProduct, deleteProduct };
