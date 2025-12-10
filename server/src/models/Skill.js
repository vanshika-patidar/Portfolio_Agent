const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'expert'], default: 'intermediate' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Skill', skillSchema);


