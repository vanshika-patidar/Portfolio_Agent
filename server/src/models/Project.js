const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    description: { type: String },
    repoUrl: { type: String },
    tags: [{ type: String }],
    // storage for uploaded zip path or single file path
    archivePath: { type: String },
    archiveOriginalName: { type: String },
    syncStatus: {
      github: { type: String, default: 'idle' },
      portfolio: { type: String, default: 'idle' },
      linkedin: { type: String, default: 'idle' }
    },
    linkedinDraft: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);


