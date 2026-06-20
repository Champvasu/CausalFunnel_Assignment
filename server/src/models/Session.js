const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  session_id: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  first_seen: {
    type: Date,
    default: Date.now
  },
  last_seen: {
    type: Date,
    default: Date.now
  },
  event_count: {
    type: Number,
    default: 0
  },
  user_agent: {
    type: String,
    default: ''
  },
  pages_visited: {
    type: [String],
    default: []
  }
});

module.exports = mongoose.model('Session', SessionSchema);
