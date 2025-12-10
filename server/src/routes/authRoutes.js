const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const User = require('../models/User');
const { createState, setToken, getState, consumeState } = require('../services/oauthSession');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, portfolioUrl, linkedinProfile, oauthState } = req.body;
    console.log('Registration attempt for:', email, 'with state:', oauthState);
    
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    
    // enforce connected accounts
    if (!oauthState) return res.status(400).json({ error: 'Connect GitHub and LinkedIn first' });
    
    const session = consumeState(oauthState);
    console.log('Session data for state:', oauthState, ':', session);
    
    if (!session || !session.github) {
      console.error('GitHub not connected for state:', oauthState);
      return res.status(400).json({ error: 'GitHub account must be connected' });
    }
    // basic portfolio URL check
    if (!/^https?:\/\//i.test(portfolioUrl || '')) {
      return res.status(400).json({ error: 'Portfolio URL must be http(s)://' });
    }
    try {
      await axios.head(portfolioUrl, { timeout: 4000 });
    } catch (_) {
      return res.status(400).json({ error: 'Portfolio URL is not reachable' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      integrations: {
        githubUsername: session.github.username, // Use GitHub username from OAuth session
        portfolioUrl,
        linkedinProfile,
        githubToken: session.github.access_token,
        linkedinAccessToken: session.linkedin ? session.linkedin.access_token : undefined
      }
    });
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
    res.json({ token, user });
  } catch (e) {
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
    res.json({ token, user });
  } catch (e) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// OAuth helper endpoints
router.get('/oauth/create-state', (req, res) => {
  const state = createState();
  res.json({ state });
});

router.get('/github/start', (req, res) => {
  const { state } = req.query;
  const clientId = process.env.GITHUB_CLIENT_ID;
  const redirectUri = `${process.env.REDIRECT_BASE_URL}/api/auth/github/callback`;
  if (!state || !clientId || !process.env.GITHUB_CLIENT_SECRET || !process.env.REDIRECT_BASE_URL) return res.status(400).send('Missing configuration');
  const url = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=repo%20user&state=${state}`;
  res.redirect(url);
});

router.get('/github/callback', async (req, res) => {
  const { code, state } = req.query;
  try {
    const clientId = process.env.GITHUB_CLIENT_ID;
    const clientSecret = process.env.GITHUB_CLIENT_SECRET;
    const tokenResp = await axios.post('https://github.com/login/oauth/access_token', 
      { 
        client_id: clientId, 
        client_secret: clientSecret, 
        code, 
        state 
      }, 
      { 
        headers: { 
          Accept: 'application/json',
          'Content-Type': 'application/json'
        } 
      }
    );
    
    // GitHub returns { access_token, token_type, scope }
    const accessToken = tokenResp.data.access_token;
    if (!accessToken) {
      throw new Error('No access token received from GitHub');
    }
    
    // Fetch GitHub user information to get the username
    const userResp = await axios.get('https://api.github.com/user', {
      headers: {
        Authorization: `token ${accessToken}`,
        Accept: 'application/vnd.github.v3+json'
      }
    });
    
    const githubUsername = userResp.data.login;
    
    setToken(state, 'github', { 
      access_token: accessToken,
      username: githubUsername 
    });
    res.send('<script>window.close()</script>');
  } catch (e) {
    console.error('GitHub auth failed:', e.message);
    res.status(500).send(`GitHub auth failed: ${e.message}`);
  }
});

router.get('/linkedin/start', (req, res) => {
  const { state } = req.query;
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const redirectUri = `${process.env.REDIRECT_BASE_URL}/api/auth/linkedin/callback`;
  if (!state || !clientId || !process.env.LINKEDIN_CLIENT_SECRET || !process.env.REDIRECT_BASE_URL) return res.status(400).send('Missing configuration');
  const url = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}&scope=w_member_social%20r_liteprofile%20r_emailaddress`;
  res.redirect(url);
});

router.get('/linkedin/callback', async (req, res) => {
  const { code, state } = req.query;
  try {
    const redirectUri = `${process.env.REDIRECT_BASE_URL}/api/auth/linkedin/callback`;
    const tokenResp = await axios.post('https://www.linkedin.com/oauth/v2/accessToken', null, {
      params: {
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET
      },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    setToken(state, 'linkedin', tokenResp.data);
    res.send('<script>window.close()</script>');
  } catch (e) {
    res.status(500).send('LinkedIn auth failed');
  }
});

router.get('/oauth/status', (req, res) => {
  const { state } = req.query;
  const s = getState(state);
  if (!s) return res.status(404).json({ error: 'not_found' });
  res.json({ connected: { github: !!s.github, linkedin: !!s.linkedin } });
});

module.exports = router;


