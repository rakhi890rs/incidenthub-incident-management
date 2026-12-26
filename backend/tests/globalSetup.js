import { MongoMemoryReplSet } from 'mongodb-memory-server';

// Starts a real, temporary MongoDB replica set for the test run, so
// transactions and unique indexes behave as they do in production.
export default async function setup({ provide }) {
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  provide('mongoUri', replSet.getUri('incidenthub-test'));
  return () => replSet.stop();
}
