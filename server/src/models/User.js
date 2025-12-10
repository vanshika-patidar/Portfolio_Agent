const mongoose = require('mongoose');

const integrationSchema = new mongoose.Schema({
  githubUsername: { type: String },
  githubToken: { type: String },
  portfolioUrl: { type: String },
  linkedinProfile: { type: String },
  linkedinAccessToken: { type: String }
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    headline: { type: String },
    integrations: integrationSchema
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);


