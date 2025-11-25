const express = require('express');
const ScheduledMessage = require('../models/ScheduledMessage');

const router = express.Router();

// Schedule message insertion either by specific date or next day-of-week + time
// Option A Body: { message: string, date: 'YYYY-MM-DD', time: 'HH:mm' }
// Option B Body: { message: string, day: 'Monday', time: 'HH:mm' }
router.post('/message', async (req, res) => {
  try {
    const { message, date, time, day } = req.body;
    if (!message) return res.status(400).json({ error: 'message required' });
    let scheduledAt;
    if (date && time) {
      scheduledAt = new Date(`${date}T${time}:00Z`);
    } else if (day && time) {
      scheduledAt = nextOccurrence(day, time);
    } else {
      return res.status(400).json({ error: 'Provide either date+time or day+time' });
    }
    if (!scheduledAt || isNaN(scheduledAt.getTime())) return res.status(400).json({ error: 'Invalid scheduling parameters' });
    const doc = await ScheduledMessage.create({ message, scheduledAt });
    res.json({ scheduledId: doc._id, scheduledAt: doc.scheduledAt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function nextOccurrence(dayName, timeStr) {
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const targetDay = days.findIndex(d => d.toLowerCase() === String(dayName).toLowerCase());
  if (targetDay < 0) return null;
  const [hh, mm] = timeStr.split(':');
  if (hh === undefined || mm === undefined) return null;
  const now = new Date();
  const result = new Date(now);
  result.setUTCHours(parseInt(hh,10), parseInt(mm,10), 0, 0);
  // Move to target day if needed
  let diff = targetDay - result.getUTCDay();
  if (diff < 0 || (diff === 0 && result <= now)) diff += 7;
  result.setUTCDate(result.getUTCDate() + diff);
  return result;
}

// List scheduled (optionally executed)
router.get('/message', async (req, res) => {
  try {
    const { executed } = req.query;
    const filter = executed === undefined ? {} : { executed: executed === 'true' };
    const items = await ScheduledMessage.find(filter).sort({ scheduledAt: 1 });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
