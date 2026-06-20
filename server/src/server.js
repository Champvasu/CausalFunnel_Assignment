require('dotenv').config();
const app = require('./app');
const connectDB = async () => {
  const mongoose = require('mongoose');
  // MONGODB_URI is the canonical name in .env.example; MONGO_URI kept for backward compat.
  const mongoURI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/causalfunnel-analytics';
  try {
    await mongoose.connect(mongoURI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};

const startServer = async () => {
  // Connect to database
  await connectDB();

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`- Health Check: http://localhost:${PORT}/health`);
    console.log(`- Tracker Script: http://localhost:${PORT}/tracker.js`);
    console.log(`- Interactive Demo Page: http://localhost:${PORT}/demo`);
  });
};

startServer();
