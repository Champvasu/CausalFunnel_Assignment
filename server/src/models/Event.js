const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
  session_id: {
    type: String,
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['page_view', 'click'],
    required: true
  },
  page_url: {
    type: String,
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  x: {
    type: Number,
    required: function() { return this.type === 'click'; }
  },
  y: {
    type: Number,
    required: function() { return this.type === 'click'; }
  },
  viewport_width: {
    type: Number,
    required: true
  },
  viewport_height: {
    type: Number,
    required: true
  },
  element_tag: {
    type: String
  },
  element_text: {
    type: String
  },
  element_id: {
    type: String
  },
  element_class: {
    type: String
  }
});

// Index event collections on { session_id: 1, timestamp: 1 } and { page_url: 1, type: 1 }
EventSchema.index({ session_id: 1, timestamp: 1 });
EventSchema.index({ page_url: 1, type: 1 });

module.exports = mongoose.model('Event', EventSchema);
