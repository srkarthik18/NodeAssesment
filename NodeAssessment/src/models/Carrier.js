const mongoose = require('mongoose');
const carrierSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }
}, { timestamps: true });
module.exports = mongoose.model('Carrier', carrierSchema);
