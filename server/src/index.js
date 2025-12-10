const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_, res) => {
  res.json({ ok: true, service: 'portfolio-agent-server' });
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/skills', require('./routes/skillRoutes'));
app.use('/api/agent', require('./routes/agentRoutes'));

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/portfolio_agent';

function connectWithRetry() {
  mongoose
    .connect(MONGO_URI)
    .then(() => {
      console.log('Connected to MongoDB');
    })
    .catch((err) => {
      console.error('Mongo connection error. Retrying in 5s...', err.message);
      setTimeout(connectWithRetry, 5000);
    });
}

// Start HTTP server first, then connect to DB with retry so nodemon doesn't crash
app.listen(PORT, () => console.log(`Server running on ${PORT}`));
connectWithRetry();


