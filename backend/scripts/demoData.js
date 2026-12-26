// Sample records for trying the app. They are ordinary database documents, so
// the dashboard calculates its numbers from them like any other data.
import { env } from '../src/config/env.js';
import { ROLES, STATUS, UPDATE_TYPES } from '../src/config/constants.js';
import { Incident } from '../src/models/Incident.js';
import { IncidentUpdate } from '../src/models/IncidentUpdate.js';
import { Service } from '../src/models/Service.js';
import { User } from '../src/models/User.js';
import { hashPassword } from '../src/services/authService.js';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const engineers = [
  { name: 'Priya Nair', email: 'priya@example.com' },
  { name: 'Arjun Mehta', email: 'arjun@example.com' },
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
];

export async function addDemoData(admin) {
  if (env.isProduction) throw new Error('Demo data is not available in production');
  if (await Service.exists({})) {
    console.log('The database already has services, so demo data was not added');
    return;
  }
  const { DEMO_PASSWORD } = process.env;
  if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 8) {
    throw new Error('Set DEMO_PASSWORD (8 or more characters) in backend/.env');
  }

  const password = await hashPassword(DEMO_PASSWORD);
  const team = [];
  for (const engineer of engineers) {
    const existing = await User.findOne({ email: engineer.email });
    team.push(existing ?? (await User.create({ ...engineer, password, role: ROLES.ENGINEER })));
  }

  const created = await Service.insertMany(
    services.map(([name, description, healthStatus]) => ({ name, description, healthStatus })),
  );
  const serviceIds = Object.fromEntries(created.map((service) => [service.name, service._id]));

  for (const sample of incidents) await addIncident(sample, { admin, team, serviceIds });

  console.log(`Added ${services.length} services and ${incidents.length} incidents`);
  console.log(`Sample engineers: ${engineers.map((e) => e.email).join(', ')} (DEMO_PASSWORD)`);
}

async function addIncident(sample, { admin, team, serviceIds }) {
  const start = Date.now() - sample.startedAgo;
  const minutesIn = (minutes) => new Date(start + minutes * MINUTE);
  const engineer = team[sample.engineer];
  const resolved = sample.status === STATUS.RESOLVED;
  const reporter = team[sample.engineer === 0 ? 1 : 0];

  // timestamps: false lets us set past dates.
  const [incident] = await Incident.insertMany(
    [
      {
        title: sample.title,
        description: sample.description,
        service: serviceIds[sample.service],
        severity: sample.severity,
        status: sample.status,
        assignedTo: engineer?._id ?? null,
        createdBy: reporter._id,
        rootCause: sample.rootCause,
        resolutionDetails: sample.resolutionDetails,
        resolvedAt: resolved ? minutesIn(sample.tookMinutes) : null,
        createdAt: minutesIn(0),
        updatedAt: minutesIn(resolved ? sample.tookMinutes : 0),
      },
    ],
    { timestamps: false },
  );

  const entries = [];
  const add = (minutes, user, type, message, move = {}) =>
    entries.push({
      incident: incident._id,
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
  await IncidentUpdate.insertMany(entries, { timestamps: false });
}
