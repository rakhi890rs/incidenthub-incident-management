import { HEALTH_STATUSES, SEVERITIES, STATUS } from '../config/constants.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';

const notResolved = { status: { $ne: STATUS.RESOLVED } };

// Groups documents by a field and counts them. Values with no documents are
// filled in as 0, so the dashboard always shows every status and severity.
async function countBy(Model, field, allValues, match = {}) {
  const rows = await Model.aggregate([
    { $match: match },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(rows.map((row) => [row._id, row.count]));
  return Object.fromEntries(allValues.map((value) => [value, counts[value] ?? 0]));
}

async function averageResolutionMs() {
  const [result] = await Incident.aggregate([
    { $match: { status: STATUS.RESOLVED } },
    { $group: { _id: null, average: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
  ]);
  return result ? Math.round(result.average) : null;
}

function busiestServices() {
  return Incident.aggregate([
    { $group: { _id: '$service', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 5 },
    // $lookup joins in the service document, much like a JOIN in SQL.
    { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
    { $unwind: '$service' },
    { $project: { name: '$service.name', count: 1 } },
  ]);
}

export async function getDashboard(user) {
  const [health, byStatus, activeBySeverity, averageMs, topServices, recent, assignedToMe] =
    await Promise.all([
      countBy(Service, 'healthStatus', HEALTH_STATUSES),
      countBy(Incident, 'status', Object.values(STATUS)),
      countBy(Incident, 'severity', SEVERITIES, notResolved),
      averageResolutionMs(),
      busiestServices(),
      Incident.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('title severity status service assignedTo createdAt')
        .populate('service', 'name')
        .populate('assignedTo', 'name')
        .lean(),
      Incident.countDocuments({ assignedTo: user._id, ...notResolved }),
    ]);

  const sum = (counts) => Object.values(counts).reduce((total, count) => total + count, 0);

  return {
    services: { total: sum(health), byHealth: health },
    incidents: {
      total: sum(byStatus),
      byStatus,
      activeBySeverity,
      activeCritical: activeBySeverity.SEV1,
      assignedToMe,
    },
    averageResolutionMs: averageMs,
    topServices,
    recentIncidents: recent,
  };
}
