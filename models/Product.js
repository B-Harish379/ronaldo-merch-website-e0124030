const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  _id: String, // we'll use simple string ids like 'p1'
  title: String,
  category: String,
  price: Number,
  images: [String],
  sizes: [String],
  rating: { type: Number, default: 4.5 },
  description: String
});

module.exports = mongoose.model('Product', ProductSchema);
