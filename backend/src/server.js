const app = require('./app');
const { connectDB } = require('./config/db');
const { port, jwtSecret } = require('./config/env');
const { seedAdmin } = require('./utils/seedAdmin');
const { seedProducts } = require('./utils/seedProducts');

async function start() {
  if (!jwtSecret) throw new Error('JWT_SECRET is not configured in backend/.env');
  await connectDB();
  await seedAdmin();
  await seedProducts();
  app.listen(port, () => console.log(`Backend listening on http://localhost:${port}`));
}

module.exports = { start };
