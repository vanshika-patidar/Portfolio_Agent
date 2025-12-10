const router = require('express').Router();
const requireAuth = require('../middleware/auth');
const agent = require('../services/agent');

router.post('/simulate', requireAuth, async (req, res) => {
  const result = await agent.runDryRun({ userId: req.userId });
  res.json({ result });
});

module.exports = router;


