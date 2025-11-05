const mongoose = require('mongoose');

const CartItemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    size: { type: String, default: null },
    qty: { type: Number, default: 1, min: 1 },
    title: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, default: '' }
  },
  { _id: false }
);

const CartSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, index: true, required: true },
    items: { type: [CartItemSchema], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cart', CartSchema);
