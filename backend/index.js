const { start } = require('./src/server');

start().catch((error) => {
  console.error('Failed to start backend:', error.message);
  process.exit(1);
});
