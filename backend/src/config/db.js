import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { IncidentUpdate } from '../models/IncidentUpdate.js';

export async function connectDB(uri, dbName) {
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10_000 });

  // A standalone MongoDB server cannot run transactions. Stopping here is safer
  // than running and risking an incident change without its timeline entry.
  const info = await mongoose.connection.db.admin().command({ hello: 1 });
  const supportsTransactions = Boolean(info.setName) || info.msg === 'isdbgrid';
  if (!supportsTransactions) {
    await mongoose.disconnect();
    throw new Error(
      'This MongoDB server does not support transactions. ' +
        'Use MongoDB Atlas, or run "npm run db:local" for a local replica set.',
    );
  }

  // Wait for unique indexes, so duplicates are rejected from the first request.
  await Promise.all([User, Service, Incident, IncidentUpdate].map((model) => model.init()));
}
