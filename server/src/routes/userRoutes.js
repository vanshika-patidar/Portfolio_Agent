const router = require('express').Router();
const User = require('../models/User');
const requireAuth = require('../middleware/auth');

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  res.json({ user });
});

router.put('/integrations', requireAuth, async (req, res) => {
  const { githubUsername, portfolioUrl, linkedinProfile } = req.body;
  const user = await User.findByIdAndUpdate(
    req.userId,
    { $set: { 'integrations.githubUsername': githubUsername, 'integrations.portfolioUrl': portfolioUrl, 'integrations.linkedinProfile': linkedinProfile } },
    { new: true }
  );
  res.json({ user });
});

router.put('/profile', requireAuth, async (req, res) => {
  const { name, headline } = req.body;
  const user = await User.findByIdAndUpdate(
    req.userId,
    { $set: { name, headline } },
    { new: true }
  );
  res.json({ user });
});

module.exports = router;


