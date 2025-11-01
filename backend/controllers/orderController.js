const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

exports.create = async (req, res) => {
  try {
    const { userId, items } = req.body;
    let totalAmount = 0;
    const validatedItems = await Promise.all(items.map(async it => {
      const product = await Product.findById(it.productId);
      const price = it.price ?? (product ? product.price : 0);
      const qty = it.quantity || 1;
      totalAmount += price * qty;
      return { productId: it.productId, quantity: qty, price };
    }));

    const order = new Order({ userId, items: validatedItems, totalAmount });
    await order.save();
    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.list = async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    let query = {};
    if (q) {
      const re = new RegExp(q, 'i');
      const users = await User.find({ name: re }).select('_id');
      const products = await Product.find({ name: re }).select('_id');
      const userIds = users.map(u => u._id);
      const productIds = products.map(p => p._id);

      query = {
        $or: [
          { userId: { $in: userIds } },
          { 'items.productId': { $in: productIds } },
          { _id: q }
        ]
      };
    }
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Order.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }).populate('userId').populate('items.productId'),
      Order.countDocuments(query)
    ]);
    const totalPages = Math.ceil(total / limit) || 1;
    res.json({ data, page, totalPages, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};