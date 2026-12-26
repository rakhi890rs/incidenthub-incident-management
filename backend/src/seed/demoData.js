// Sample records for trying the app. They are ordinary database documents, so
// the dashboard calculates its numbers from them like any other data.
import mongoose from 'mongoose';
import { ROLES, STATUS, UPDATE_TYPES } from '../config/constants.js';
import { Incident } from '../models/Incident.js';
import { IncidentUpdate } from '../models/IncidentUpdate.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { hashPassword } from '../services/authService.js';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const engineers = [
  { name: 'Priya Nair', email: 'priya@example.com' },
  { name: 'Arjun Mehta', email: 'arjun@example.com' },
  { name: 'Neha Kapoor', email: 'neha@example.com' },
];

const services = [
  ['Payments API', 'Charges cards and handles refunds for checkout.', 'Down'],
  ['Auth Service', 'Signs users in and issues session tokens.', 'Healthy'],
  ['Notification Worker', 'Sends email and SMS from the message queue.', 'Degraded'],
  ['Web Frontend', 'The customer-facing website.', 'Healthy'],
  ['Search Index', 'Product search and suggestions.', 'Healthy'],
];

// startedAgo: how long ago it was reported. tookMinutes: time to resolve.
const incidents = [
  {
    title: 'Card payments failing at checkout',
    description:
      'About 40% of card payments return a 502 error. Customers see "Payment failed" and retry, which adds more load.',
    service: 'Payments API',
    severity: 'SEV1',
    engineer: 0,
    status: STATUS.INVESTIGATING,
    startedAgo: 50 * MINUTE,
    notes: [
      'Errors started right after the 12:40 deploy. Checking what changed.',
      'Database connections are at the limit. Looks like the pool setting was lowered.',
    ],
  },
  {
    title: 'Password reset emails arriving late',
    description:
      'Reset emails take 10 to 15 minutes to arrive. The message queue is growing faster than the workers can clear it.',
    service: 'Notification Worker',
    severity: 'SEV2',
    engineer: 1,
    status: STATUS.OPEN,
    startedAgo: 3 * 60 * MINUTE,
  },
  {
    title: 'Refund button shows twice on order page',
    description:
      'On small screens the refund button is drawn twice. Both buttons work, so this is a display problem only.',
    service: 'Payments API',
    severity: 'SEV3',
    status: STATUS.OPEN,
    startedAgo: 7 * 60 * MINUTE,
  },
  {
    title: 'Payments timing out during sale traffic',
    description:
      'Payment requests took over 30 seconds during the evening sale and many were abandoned.',
    service: 'Payments API',
    severity: 'SEV1',
    engineer: 0,
    status: STATUS.RESOLVED,
    startedAgo: 9 * DAY,
    tookMinutes: 95,
    notes: ['Slow requests are all waiting for a database connection.'],
    rootCause:
      'The database connection pool was limited to 10, too low for sale traffic, so requests queued for a free connection.',
    resolutionDetails: 'Raised the pool size to 50 and added an alert at 80% pool usage.',
  },
  {
    title: 'Users logged out every few minutes',
    description: 'Several users report being sent back to the login page while working.',
    service: 'Auth Service',
    severity: 'SEV2',
    engineer: 1,
    status: STATUS.RESOLVED,
    startedAgo: 6 * DAY,
    tookMinutes: 140,
    notes: ['Only happens when a request reaches the second server.'],
    rootCause:
      'One of the two servers was running with an old token secret, so it rejected valid sessions.',
    resolutionDetails:
      'Updated the secret and restarted the server. Both now read it from the same place.',
  },
  {
    title: 'Duplicate order confirmation SMS',
    description: 'Some customers received the same confirmation SMS two or three times.',
    service: 'Notification Worker',
    severity: 'SEV3',
    engineer: 1,
    status: STATUS.RESOLVED,
    startedAgo: 4 * DAY,
    tookMinutes: 210,
    rootCause:
      'The worker crashed after sending but before marking the message as done, so it was sent again.',
    resolutionDetails:
      'The worker now stores a message id and skips any message it has already sent.',
  },
  {
    title: 'Search returns no results for new products',
    description:
      'Products added since the morning do not appear in search, although their pages open normally.',
    service: 'Search Index',
    severity: 'SEV2',
    engineer: 0,
    status: STATUS.RESOLVED,
    startedAgo: 2 * DAY,
    tookMinutes: 60,
    rootCause: 'The indexing job stopped after the server disk filled up with old logs.',
    resolutionDetails:
      'Cleared the logs, ran the job again and set logs to be deleted after 7 days.',
  },
  {
    title: 'Homepage images loading slowly',
    description:
      'Large banner images take 5 to 8 seconds to appear on mobile connections. The rest of the page is fine.',
    service: 'Web Frontend',
    severity: 'SEV3',
    engineer: 2,
    status: STATUS.INVESTIGATING,
    startedAgo: 5 * 60 * MINUTE,
    notes: ['The new banners are 4 MB each. Last month they were about 200 KB.'],
  },
  {
    title: 'Nobody can log in',
    description:
      'Every login attempt fails with a server error. People who are already logged in are not affected.',
    service: 'Auth Service',
    severity: 'SEV1',
    engineer: 2,
    status: STATUS.RESOLVED,
    startedAgo: 12 * DAY,
    tookMinutes: 45,
    notes: ['The logs show certificate errors when the service calls the user database.'],
    rootCause: 'The security certificate for the user database expired overnight.',
    resolutionDetails:
      'Renewed the certificate, and added a reminder 30 days before the next one expires.',
  },
  {
    title: 'Checkout button missing in Safari',
    description:
      'Safari users see an empty space where the checkout button should be. Other browsers work.',
    service: 'Web Frontend',
    severity: 'SEV2',
    engineer: 1,
    status: STATUS.RESOLVED,
    startedAgo: 15 * DAY,
    tookMinutes: 80,
    rootCause: 'The last release used a style that older Safari versions do not support.',
    resolutionDetails:
      'Replaced the style with one that every supported browser understands, and added Safari to the release checks.',
  },
];

// Safe to run many times. It only adds what is missing, and never changes or
// deletes a record that is already there.
export async function addDemoData(admin, demoPassword) {
  if (!demoPassword || demoPassword.length < 8) {
    throw new Error('Set DEMO_PASSWORD to 8 or more characters');
  }

  const team = [];
  for (const engineer of engineers) team.push(await findOrCreateEngineer(engineer, demoPassword));

  const serviceIds = {};
  let addedServices = 0;
  for (const [name, description, healthStatus] of services) {
    // The same case-insensitive comparison as the unique index on the name.
    const existing = await Service.findOne({ name }).collation({ locale: 'en', strength: 2 });
    const service = existing ?? (await Service.create({ name, description, healthStatus }));
    if (!existing) addedServices += 1;
    serviceIds[name] = service._id;
  }

  let addedIncidents = 0;
  for (const [index, sample] of incidents.entries()) {
    if (await addIncident(sample, index, { admin, team, serviceIds })) addedIncidents += 1;
  }

  return { services: addedServices, incidents: addedIncidents };
}

async function findOrCreateEngineer(engineer, demoPassword) {
  const existing = await User.findOne({ email: engineer.email });
  if (existing) return existing;
  const password = await hashPassword(demoPassword);
  return User.create({ ...engineer, password, role: ROLES.ENGINEER });
}

// Each sample incident always gets the same id, so it is recognised on the next
// run even if somebody has renamed or resolved it since.
const sampleId = (index) => `de${String(index + 1).padStart(22, '0')}`;

async function addIncident(sample, index, { admin, team, serviceIds }) {
  const _id = sampleId(index);
  const service = serviceIds[sample.service];
  if (await Incident.exists({ $or: [{ _id }, { title: sample.title, service }] })) return false;

  const start = Date.now() - sample.startedAgo;
  const minutesIn = (minutes) => new Date(start + minutes * MINUTE);
  const engineer = team[sample.engineer];
  const reporter = team[sample.engineer === 0 ? 1 : 0];
  const resolved = sample.status === STATUS.RESOLVED;

  const entries = [];
  const add = (minutes, user, type, message, move = {}) =>
    entries.push({
      incident: _id,
      performedBy: user._id,
      createdAt: minutesIn(minutes),
      type,
      message,
      ...move,
    });

  add(0, reporter, UPDATE_TYPES.CREATED, `Reported as ${sample.severity}`, {
    newStatus: STATUS.OPEN,
  });
  if (engineer) add(4, admin, UPDATE_TYPES.ASSIGNED, `Assigned to ${engineer.name}`);
  if (sample.status !== STATUS.OPEN) {
    add(7, engineer, UPDATE_TYPES.STATUS_CHANGED, 'Investigation started', {
      previousStatus: STATUS.OPEN,
      newStatus: STATUS.INVESTIGATING,
    });
  }
  (sample.notes ?? []).forEach((note, i) => add(15 + i * 12, engineer, UPDATE_TYPES.NOTE, note));
  if (resolved) {
    add(sample.tookMinutes, engineer, UPDATE_TYPES.ROOT_CAUSE, sample.rootCause);
    add(sample.tookMinutes, engineer, UPDATE_TYPES.RESOLVED, sample.resolutionDetails, {
      previousStatus: STATUS.INVESTIGATING,
      newStatus: STATUS.RESOLVED,
    });
  }

  const incident = {
    _id,
    title: sample.title,
    description: sample.description,
    service,
    severity: sample.severity,
    status: sample.status,
    assignedTo: engineer?._id ?? null,
    createdBy: reporter._id,
    rootCause: sample.rootCause,
    resolutionDetails: sample.resolutionDetails,
    resolvedAt: resolved ? minutesIn(sample.tookMinutes) : null,
    createdAt: minutesIn(0),
    updatedAt: entries.at(-1).createdAt,
  };

  // Both or neither, as in the app. timestamps: false allows past dates.
  await mongoose.connection.transaction(async (session) => {
    await Incident.insertMany([incident], { session, timestamps: false });
    await IncidentUpdate.insertMany(entries, { session, timestamps: false });
  });
  return true;
}
