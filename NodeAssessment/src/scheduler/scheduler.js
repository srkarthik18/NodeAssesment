const nodeCron = require('node-cron');
const ScheduledMessage = require('../models/ScheduledMessage');

function initScheduler() {
  // Run every minute
  nodeCron.schedule('* * * * *', async () => {
    const now = new Date();
    try {
      const due = await ScheduledMessage.find({ executed: false, scheduledAt: { $lte: now } });
      for (const msg of due) {
        msg.executed = true;
        msg.executedAt = new Date();
        await msg.save();
        console.log(`Executed scheduled message ${msg._id}`);
      }
    } catch (err) {
      console.error('Scheduler error', err.message);
    }
  });
  console.log('Scheduler initialized');
}

module.exports = { initScheduler };
