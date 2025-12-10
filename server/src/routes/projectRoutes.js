const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const requireAuth = require('../middleware/auth');
const Project = require('../models/Project');
const agent = require('../services/agent');

const upload = multer({ dest: path.join(process.cwd(), 'server', 'uploads') });

router.get('/', requireAuth, async (req, res) => {
  const items = await Project.find({ ownerId: req.userId }).sort({ createdAt: -1 });
  res.json({ items });
});

router.post('/create', requireAuth, upload.single('archive'), async (req, res) => {
  const { name, description, tags } = req.body;
  const archivePath = req.file ? req.file.path : undefined;
  const archiveOriginalName = req.file ? req.file.originalname : undefined;
  const parsedTags = Array.isArray(tags)
    ? tags
    : String(tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
  const project = await Project.create({ ownerId: req.userId, name, description, tags: parsedTags, archivePath, archiveOriginalName });

  // trigger agent asynchronously (no await)
  agent.handleProjectCreated(project).catch((e) => console.error('Agent error', e));

  res.json({ project });
});

router.put('/:id', requireAuth, async (req, res) => {
  const { name, description, tags } = req.body;
  const parsedTags = Array.isArray(tags)
    ? tags
    : String(tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, ownerId: req.userId },
    { $set: { name, description, tags: parsedTags } },
    { new: true }
  );
  if (!project) return res.status(404).json({ error: 'Project not found' });
  
  // Re-sync to GitHub if repo exists
  if (project.repoUrl) {
    agent.handleProjectCreated(project).catch((e) => console.error('Agent error', e));
  }
  
  res.json({ project });
});

router.get('/:id', requireAuth, async (req, res) => {
  const project = await Project.findOne({ _id: req.params.id, ownerId: req.userId });
  if (!project) return res.status(404).json({ error: 'Project not found' });
  res.json({ project });
});

module.exports = router;


