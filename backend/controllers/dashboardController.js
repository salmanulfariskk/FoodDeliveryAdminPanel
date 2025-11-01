const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

exports.getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();
    const ordersAgg = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' }
        }
      }
    ]);
    const totals = ordersAgg[0] || { totalOrders: 0, totalRevenue: 0 };
    res.json({
      totalUsers,
      totalProducts,
      totalOrders: totals.totalOrders || 0,
      totalRevenue: totals.totalRevenue || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};