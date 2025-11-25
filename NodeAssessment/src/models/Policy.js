const mongoose = require('mongoose');
const policySchema = new mongoose.Schema({
  policyNumber: { type: String, required: true, index: true },
  startDate: { type: Date },
  endDate: { type: Date },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent' },
  account: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'PolicyCategory' },
  carrier: { type: mongoose.Schema.Types.ObjectId, ref: 'Carrier' }
}, { timestamps: true });
module.exports = mongoose.model('Policy', policySchema);
