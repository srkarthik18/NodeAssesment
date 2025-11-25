const { parentPort, workerData } = require('worker_threads');
const mongoose = require('mongoose');
require('dotenv').config();
const { parseFile } = require('../utils/parser');
const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const PolicyCategory = require('../models/PolicyCategory');
const Carrier = require('../models/Carrier');
const Policy = require('../models/Policy');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const rows = await parseFile(workerData.filePath, workerData.originalName);
    let stats = { agents: 0, users: 0, accounts: 0, categories: 0, carriers: 0, policies: 0 };

    for (const row of rows) {
      // Expected columns (adjust as per actual sheet)
      const agentName = row['Agent Name'] || row['Agent'] || row['agent_name'];
      const firstName = row['first name'] || row['First Name'] || row['firstName'];
      if (!firstName) continue; // skip incomplete rows
      const dobRaw = row['DOB'] || row['dob'];
      const address = row['address'];
      const phone = row['phone number'] || row['phone'];
      const state = row['state'];
      const zip = row['zip code'] || row['zip'];
      const email = row['email'];
      const gender = row['gender'];
      const userType = row['userType'] || row['user_type'];
      const accountName = row['Account Name'] || row['account_name'];
      const categoryName = row['category_name'] || row['Policy Category'] || row['LOB'];
      const carrierName = row['company_name'] || row['Policy Carrier'];
      const policyNumber = row['policy number'] || row['policy_number'];
      const startDateRaw = row['policy start date'] || row['start_date'];
      const endDateRaw = row['policy end date'] || row['end_date'];

      let agentDoc = null;
      if (agentName) {
        agentDoc = await Agent.findOneAndUpdate({ name: agentName }, { name: agentName }, { upsert: true, new: true });
        if (agentDoc.wasNew) stats.agents++; // not reliable, skip
      }
      let userDoc = await User.findOne({ firstName, email });
      if (!userDoc) {
        userDoc = await User.create({ firstName, dob: parseDate(dobRaw), address, phone, state, zip, email, gender, userType, agent: agentDoc?._id });
        stats.users++;
      }
      let accountDoc = null;
      if (accountName) {
        accountDoc = await Account.findOne({ name: accountName, user: userDoc._id });
        if (!accountDoc) { accountDoc = await Account.create({ name: accountName, user: userDoc._id }); stats.accounts++; }
      }
      let categoryDoc = null;
      if (categoryName) {
        categoryDoc = await PolicyCategory.findOneAndUpdate({ name: categoryName }, { name: categoryName }, { upsert: true, new: true });
      }
      let carrierDoc = null;
      if (carrierName) {
        carrierDoc = await Carrier.findOneAndUpdate({ name: carrierName }, { name: carrierName }, { upsert: true, new: true });
      }
      if (policyNumber) {
        const existingPolicy = await Policy.findOne({ policyNumber, user: userDoc._id });
        if (!existingPolicy) {
          await Policy.create({ policyNumber, startDate: parseDate(startDateRaw), endDate: parseDate(endDateRaw), user: userDoc._id, agent: agentDoc?._id, account: accountDoc?._id, category: categoryDoc?._id, carrier: carrierDoc?._id });
          stats.policies++;
        }
      }
    }

    parentPort.postMessage({ status: 'done', stats });
    await mongoose.disconnect();
  } catch (err) {
    parentPort.postMessage({ status: 'error', error: err.message });
    try { await mongoose.disconnect(); } catch {}
  }
})();

function parseDate(val) {
  if (!val) return undefined;
  const d = new Date(val);
  return isNaN(d.getTime()) ? undefined : d;
}
