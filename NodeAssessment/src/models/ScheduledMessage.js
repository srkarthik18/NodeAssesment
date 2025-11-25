const mongoose = require('mongoose');
const scheduledMessageSchema = new mongoose.Schema({
  message: { type: String, required: true },
  scheduledAt: { type: Date, required: true },
  executed: { type: Boolean, default: false },
  executedAt: { type: Date }
}, { timestamps: true });
module.exports = mongoose.model('ScheduledMessage', scheduledMessageSchema);
