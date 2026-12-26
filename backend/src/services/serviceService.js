import { STATUS } from '../config/constants.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';

// One aggregation counts incidents for every service, which avoids running a
// separate query per service.
async function countIncidents(match = {}) {
  const rows = await Incident.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$service',
        total: { $sum: 1 },
        active: { $sum: { $cond: [{ $ne: ['$status', STATUS.RESOLVED] }, 1, 0] } },
      },
    },
  ]);
  return new Map(rows.map((row) => [String(row._id), row]));
}

function withCounts(service, counts) {
  const row = counts.get(String(service._id));
  return { ...service, incidentCount: row?.total ?? 0, activeIncidentCount: row?.active ?? 0 };
}

export async function listServices() {
  const [services, counts] = await Promise.all([
    Service.find().sort({ name: 1 }).lean(),
    countIncidents(),
  ]);
  return services.map((service) => withCounts(service, counts));
}

export async function getService(id) {
  const service = await Service.findById(id).lean();
  if (!service) throw new AppError(404, 'Service not found');
  return withCounts(service, await countIncidents({ service: service._id }));
}

export const createService = (data) => Service.create(data);

export async function updateService(id, changes) {
  const service = await Service.findByIdAndUpdate(id, changes, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!service) throw new AppError(404, 'Service not found');
  return service;
}

export async function listResolvedIncidents(serviceId) {
  if (!(await Service.exists({ _id: serviceId }))) throw new AppError(404, 'Service not found');
  return Incident.find({ service: serviceId, status: STATUS.RESOLVED })
    .sort({ resolvedAt: -1 })
    .limit(10)
    .select('title severity rootCause resolutionDetails resolvedAt')
    .lean();
}
