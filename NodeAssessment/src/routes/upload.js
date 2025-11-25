const express = require('express');
const multer = require('multer');
const path = require('path');
const { Worker } = require('worker_threads');
const fs = require('fs');

const router = express.Router();
const upload = multer({ dest: path.join(process.cwd(), 'uploads') });

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'file is required (field name: file)' });
  const filePath = req.file.path;
  const originalName = req.file.originalname;
  const worker = new Worker(path.join(__dirname, '..', 'workers', 'ingestWorker.js'), { workerData: { filePath, originalName } });
  worker.on('message', (msg) => {
    if (msg.status === 'done') {
      res.json({ status: 'completed', stats: msg.stats });
    } else {
      res.status(500).json({ status: 'error', error: msg.error });
    }
    // cleanup temp file
    fs.unlink(filePath, () => {});
  });
  worker.on('error', (err) => {
    fs.unlink(filePath, () => {});
    res.status(500).json({ status: 'error', error: err.message });
  });
});

module.exports = router;
