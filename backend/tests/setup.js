import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { connectDB } from '../src/config/db.js';

beforeAll(() => connectDB(inject('mongoUri')));

beforeEach(async () => {
  // Uses the raw driver, because the timeline model blocks deletes.
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(() => mongoose.disconnect());
