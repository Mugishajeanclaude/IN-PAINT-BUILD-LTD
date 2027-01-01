const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { adminEmail, adminPassword } = require('../config/env');

async function seedAdmin() {
  if (!adminEmail || !adminPassword) return;
  const exists = await User.exists({ email: adminEmail });
  if (exists) return;

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await User.create({
    name: 'Administrator',
    email: adminEmail,
    passwordHash,
    role: 'admin',
  });
  console.log('Initial admin account created:', adminEmail);
}

module.exports = { seedAdmin };
