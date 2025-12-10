const router = require('express').Router();
const requireAuth = require('../middleware/auth');
const Skill = require('../models/Skill');
const agent = require('../services/agent');

router.get('/', requireAuth, async (req, res) => {
  const items = await Skill.find({ ownerId: req.userId }).sort({ createdAt: -1 });
  res.json({ items });
});

router.post('/add', requireAuth, async (req, res) => {
  const { name, level } = req.body;
  const skill = await Skill.create({ ownerId: req.userId, name, level });
  agent.handleSkillAdded(skill).catch((e) => console.error('Agent error', e));
  res.json({ skill });
});

module.exports = router;


