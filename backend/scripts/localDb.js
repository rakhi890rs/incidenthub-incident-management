// Runs a real MongoDB replica set on this computer, so the project works
// without an Atlas account. Data is kept in backend/.data between runs.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const PORT = 27018;
const dbPath = fileURLToPath(new URL('../.data/db', import.meta.url));
mkdirSync(dbPath, { recursive: true });

console.log('Starting MongoDB (the first run downloads it, which can take a few minutes)...');
const replSet = await MongoMemoryReplSet.create({
  replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger' },
  instanceOpts: [{ port: PORT, dbPath, storageEngine: 'wiredTiger' }],
});

console.log('MongoDB is ready. Keep this terminal open, and use this in backend/.env:');
console.log(`MONGODB_URI=mongodb://127.0.0.1:${PORT}/incidenthub?replicaSet=rs0`);

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await replSet.stop({ doCleanup: false });
    process.exit(0);
  });
}
