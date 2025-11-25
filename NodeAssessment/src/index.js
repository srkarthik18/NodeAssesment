// Entry point with cluster for CPU monitoring (improved using pidusage fallback to process.cpuUsage)
const cluster = require('cluster');
require('dotenv').config();

const CPU_THRESHOLD = parseFloat(process.env.CPU_THRESHOLD || '70');
const CPU_CHECK_INTERVAL_MS = parseInt(process.env.CPU_CHECK_INTERVAL_MS || '5000');

let pidusage; // lazy require to allow app run even if not installed
try { pidusage = require('pidusage'); } catch (_) { pidusage = null; }

if (cluster.isMaster) {
  console.log(`Master ${process.pid} started. Monitoring CPU (threshold ${CPU_THRESHOLD}%). Using ${pidusage ? 'pidusage' : 'process.cpuUsage()'} method.`);
  let worker = cluster.fork();
  let lastUsage = process.cpuUsage();
  let lastTime = Date.now();

  async function checkCpu() {
    if (!worker || !worker.process) return;
    let percent;
    if (pidusage) {
      try {
        const stat = await pidusage(worker.process.pid);
        percent = stat.cpu; // already a percent across cores
      } catch (e) {
        percent = undefined;
      }
    }
    if (percent === undefined) {
      // Fallback approximate calculation (user+system time / interval / cores)
      const current = process.cpuUsage();
      const now = Date.now();
      const intervalMs = now - lastTime;
      const userDiff = current.user - lastUsage.user; // microseconds
      const sysDiff = current.system - lastUsage.system;
      lastUsage = current;
      lastTime = now;
      const totalDiffMs = (userDiff + sysDiff) / 1000; // ms of CPU time used by master only
      // Scale to percentage (not perfect, but indicative).
      percent = Math.min(100, (totalDiffMs / intervalMs) * 100);
    }

    if (percent >= CPU_THRESHOLD) {
      console.warn(`CPU ${percent.toFixed(2)}% >= ${CPU_THRESHOLD}%. Restarting worker.`);
      if (worker && worker.process) worker.process.kill();
      setTimeout(() => { worker = cluster.fork(); }, 500);
    }
  }
  setInterval(checkCpu, CPU_CHECK_INTERVAL_MS);
  cluster.on('exit', (w, code, signal) => {
    console.log(`Worker ${w.process.pid} exited code=${code} signal=${signal}`);
  });
} else {
  const express = require('express');
  const { connectDb } = require('./config/db');
  const uploadRoutes = require('./routes/upload');
  const policyRoutes = require('./routes/policy');
  const scheduleRoutes = require('./routes/schedule');
  const { initScheduler } = require('./scheduler/scheduler');

  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => res.json({ status: 'ok', pid: process.pid }));
  app.use('/api/upload', uploadRoutes);
  app.use('/api/policies', policyRoutes);
  app.use('/api/schedule', scheduleRoutes);

  const PORT = process.env.PORT || 3000;
  connectDb().then(() => {
    initScheduler();
    app.listen(PORT, () => console.log(`Worker ${process.pid} listening on port ${PORT}`));
  }).catch(err => {
    console.error('DB connection failed', err);
    process.exit(1);
  });
}
