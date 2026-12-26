import { getDashboard } from '../services/dashboardService.js';
import { sendSuccess } from '../utils/sendSuccess.js';

export async function show(req, res) {
  sendSuccess(res, { data: await getDashboard(req.user) });
}
