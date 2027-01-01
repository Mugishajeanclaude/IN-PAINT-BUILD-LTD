const mongoose = require('mongoose');
const { mongodbUri } = require('./env');

async function connectDB() {
  if (!mongodbUri || mongodbUri.includes('<YOUR_ATLAS_PASSWORD>')) {
    throw new Error(
      'MONGODB_URI is not configured. Replace <YOUR_ATLAS_PASSWORD> in backend/.env with your Atlas password.'
    );
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(mongodbUri, {
    serverApi: { version: '1', strict: true, deprecationErrors: true },
  });

  console.log('MongoDB connected:', mongoose.connection.name || 'cluster');
  return mongoose.connection;
}

module.exports = { connectDB };
