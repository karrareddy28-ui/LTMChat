const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

const uploadDir = process.env.VERCEL ? '/tmp/files' : path.join(__dirname, '../../uploads/files');
try {
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
} catch (err) {
  console.log('Skipping directory creation for files (likely read-only filesystem)');
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024 }
});

router.post('/upload', upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files?.length) return res.status(400).json({ error: 'No files uploaded' });
    const files = await Promise.all(req.files.map(file =>
      prisma.file.create({
        data: {
          name: file.originalname,
          url: `/uploads/files/${file.filename}`,
          mimeType: file.mimetype,
          size: file.size,
          uploaderId: req.user.id
        }
      })
    ));
    res.status(201).json(files);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
