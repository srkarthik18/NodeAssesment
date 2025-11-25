const mongoose = require('mongoose');
const policyCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }
}, { timestamps: true });
module.exports = mongoose.model('PolicyCategory', policyCategorySchema);
