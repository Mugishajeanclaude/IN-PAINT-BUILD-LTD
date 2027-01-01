const User = require('../models/User');
const Project = require('../models/Project');
const Settings = require('../models/Settings');
const Inquiry = require('../models/Inquiry');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');

const summary = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    admins,
    technicians,
    customers,
    activeUsers,
    totalProjects,
    pendingProjects,
    inProgressProjects,
    completedProjects,
    cancelledProjects,
    settings,
    recentUsers,
    recentProjects,
    totalInquiries,
    newInquiries,
    recentInquiries,
    totalOrders,
    pendingOrders,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'admin' }),
    User.countDocuments({ role: 'technician' }),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ status: 'active' }),
    Project.countDocuments({}),
    Project.countDocuments({ status: 'pending' }),
    Project.countDocuments({ status: 'in-progress' }),
    Project.countDocuments({ status: 'completed' }),
    Project.countDocuments({ status: 'cancelled' }),
    Settings.findOne({ key: 'company' }),
    User.find({}).sort({ createdAt: -1 }).limit(5),
    Project.find({}).sort({ createdAt: -1 }).limit(5),
    Inquiry.countDocuments({}),
    Inquiry.countDocuments({ status: 'new' }),
    Inquiry.find({}).sort({ createdAt: -1 }).limit(5),
    Order.countDocuments({}),
    Order.countDocuments({ status: 'pending' }),
    Order.find({}).populate('customer', 'name email').sort({ createdAt: -1 }).limit(5),
  ]);

  const completionRate =
    totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;

  res.json({
    counts: { totalUsers, admins, technicians, customers, activeUsers },
    projectCounts: {
      total: totalProjects,
      pending: pendingProjects,
      inProgress: inProgressProjects,
      completed: completedProjects,
      cancelled: cancelledProjects,
    },
    completionRate,
    recentUsers: recentUsers.map((u) => (typeof u.toPublic === 'function' ? u.toPublic() : u)),
    recentProjects,
    inquiryCounts: { total: totalInquiries, newCount: newInquiries },
    recentInquiries,
    orderCounts: { total: totalOrders, pending: pendingOrders },
    recentOrders,
    settingsConfigured: Boolean(settings?.phone || settings?.email || settings?.address),
  });
});

module.exports = { summary };
