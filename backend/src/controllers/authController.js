import * as authService from '../services/authService.js';
import { clearAuthCookie, setAuthCookie } from '../utils/authCookie.js';
import { sendSuccess } from '../utils/sendSuccess.js';

export async function register(req, res) {
  const user = await authService.registerUser(req.validated.body);
  setAuthCookie(res, user._id);
  sendSuccess(res, { status: 201, message: 'Account created', data: user });
}

export async function login(req, res) {
  const user = await authService.loginUser(req.validated.body);
  setAuthCookie(res, user._id);
  sendSuccess(res, { message: 'Logged in', data: user });
}

export function logout(req, res) {
  clearAuthCookie(res);
  sendSuccess(res, { message: 'Logged out' });
}

export function me(req, res) {
  sendSuccess(res, { data: authService.toPublicUser(req.user) });
}

export async function listUsers(req, res) {
  sendSuccess(res, { data: await authService.listUsers(req.validated.query) });
}
