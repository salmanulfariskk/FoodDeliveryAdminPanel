const User = require('../models/User');

exports.list = async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    let query = {};
    if (q) {
      const re = new RegExp(q, 'i');
      query = { $or: [{ name: re }, { email: re }, { mobile: re }] };
    }
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      User.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      User.countDocuments(query)
    ]);
    const totalPages = Math.ceil(total / limit) || 1;
    res.json({ data, page, totalPages, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const u = new User(req.body);
    await u.save();
    res.status(201).json(u);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const u = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(u);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};