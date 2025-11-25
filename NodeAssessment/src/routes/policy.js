const express = require('express');
const Policy = require('../models/Policy');
const User = require('../models/User');

const router = express.Router();

// Search policies by user firstName or email
router.get('/search', async (req, res) => {
  try {
    const { firstName, email } = req.query;
    if (!firstName && !email) return res.status(400).json({ error: 'Provide firstName or email query param' });
    const user = await User.findOne(firstName ? { firstName } : { email });
    if (!user) return res.json({ policies: [] });
    const policies = await Policy.find({ user: user._id })
      .populate('category carrier agent account user', 'name firstName email');
    res.json({ user: { id: user._id, firstName: user.firstName, email: user.email }, policies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Aggregation per user
router.get('/aggregate', async (req, res) => {
  try {
    const agg = await Policy.aggregate([
      { $group: { _id: '$user', count: { $sum: 1 }, categories: { $addToSet: '$category' }, carriers: { $addToSet: '$carrier' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $lookup: { from: 'policycategories', localField: 'categories', foreignField: '_id', as: 'categoryDocs' } },
      { $lookup: { from: 'carriers', localField: 'carriers', foreignField: '_id', as: 'carrierDocs' } },
      { $project: { _id: 0, userId: '$user._id', firstName: '$user.firstName', email: '$user.email', policyCount: '$count', categories: '$categoryDocs.name', carriers: '$carrierDocs.name' } }
    ]);
    res.json({ data: agg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
