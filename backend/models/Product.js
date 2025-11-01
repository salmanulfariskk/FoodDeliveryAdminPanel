const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    price: { type: Number, required: true },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    imageUrl: { type: String }, 
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);
