import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { seed } from './seed/index.js';

try {
  await connectDB(env.MONGODB_URI, env.MONGODB_DB_NAME);
  console.log(`Connected to MongoDB database "${env.MONGODB_DB_NAME}"`);
} catch (error) {
  console.error(`Could not connect to MongoDB: ${error.message}`);
  process.exit(1);
}

if (env.SEED_ON_START === 'true') {
  // The app still works without sample data, so a problem here is only logged.
  await seed({ demo: true }).catch((error) => console.error(`Seeding failed: ${error.message}`));
}

const server = createApp().listen(env.PORT, (error) => {
  if (error) {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  }
  console.log(`API ready at http://localhost:${env.PORT}/api`);
});

// Finish current requests before stopping.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
}
