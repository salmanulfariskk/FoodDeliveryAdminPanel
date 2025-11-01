const Product = require('../models/Product');
const cloudinary = require('cloudinary').v2;
const upload = require('../config/cloudinary');

function getPublicIdFromUrl(url) {
  const parts = url.split('/');
  const publicId = parts[parts.length - 1].split('.')[0];
  return publicId;
}

exports.list = async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;
    let query = {};
    if (q) {
      const re = new RegExp(q, 'i');
      query = { $or: [{ name: re }] };
    }
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Product.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }).populate('categoryId'),
      Product.countDocuments(query)
    ]);
    const totalPages = Math.ceil(total / limit) || 1;
    res.json({ data, page, totalPages, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.create = async (req, res) => {
  const { name, categoryId, price, status } = req.body;
  const file = req.file;
  try {
    const p = new Product({ name, categoryId, price, status });
    if (file != null) p.imageUrl = file.path;
    await p.save();
    res.status(201).json(await p.populate('categoryId'));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.update = async (req, res) => {
  const file = req.file;
  try {
    let p = await Product.findById(req.params.id);
    if (file != null && p.imageUrl != null) {
      const publicId = getPublicIdFromUrl(p.imageUrl);
      await cloudinary.uploader.destroy(publicId);
    }
    p = await p.updateOne(
      { ...req.body, imageUrl: file != null ? file.path : undefined },
      { new: true }
    );
    res.json(p);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};