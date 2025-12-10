const crypto = require('crypto');

const stateStore = new Map();

// Clean up old states every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [state, entry] of stateStore.entries()) {
    if (now - entry.createdAt > 10 * 60 * 1000) { // 10 minutes
      stateStore.delete(state);
    }
  }
}, 10 * 60 * 1000); // Run every 10 minutes

function createState() {
  const state = crypto.randomBytes(16).toString('hex');
  stateStore.set(state, { github: null, linkedin: null, createdAt: Date.now() });
  return state;
}

function setToken(state, provider, token) {
  const entry = stateStore.get(state);
  if (!entry) return false;
  entry[provider] = token;
  stateStore.set(state, entry);
  return true;
}

function getState(state) {
  return stateStore.get(state) || null;
}

function consumeState(state) {
  const entry = stateStore.get(state) || null;
  if (entry) {
    // Only delete if the state is more than 5 minutes old to prevent race conditions
    const now = Date.now();
    if (now - entry.createdAt > 5 * 60 * 1000) {
      stateStore.delete(state);
    }
  }
  return entry;
}

module.exports = { createState, setToken, getState, consumeState };


