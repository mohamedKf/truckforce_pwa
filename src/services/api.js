// TruckForce PWA — API Service
// Connects to same Railway backend as Flutter app

const getBaseUrl = () => {
  const saved = localStorage.getItem('server_url') || 'https://truckforce-production.up.railway.app';
  const clean = saved.replace(/\/+$/, '');
  return clean.endsWith('/api') ? clean : `${clean}/api`;
};

const getToken = () => localStorage.getItem('driver_token');

const headers = () => ({
  'Content-Type': 'application/json',
  ...(getToken() ? { Authorization: `Token ${getToken()}` } : {}),
});

const req = async (method, path, body = null) => {
  const url = `${getBaseUrl()}/${path}`;
  const opts = { method, headers: headers() };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

const upload = async (path, formData) => {
  const url = `${getBaseUrl()}/${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { ...(getToken() ? { Authorization: `Token ${getToken()}` } : {}) },
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
};

export const api = {
  // Auth
  login: (username, password) => req('POST', 'auth/driver/login/', { username, password }),
  logout: () => req('POST', 'auth/driver/logout/'),

  // Attendance
  clockIn: (lat, lng) => req('POST', 'attendance/clock-in/', {
    ...(lat ? { latitude: parseFloat(lat.toFixed(6)) } : {}),
    ...(lng ? { longitude: parseFloat(lng.toFixed(6)) } : {}),
  }),
  clockOut: (lat, lng, notes = '') => req('POST', 'attendance/clock-out/', {
    ...(lat ? { latitude: parseFloat(lat.toFixed(6)) } : {}),
    ...(lng ? { longitude: parseFloat(lng.toFixed(6)) } : {}),
    ...(notes ? { notes } : {}),
  }),
  getAttendance: (from, to) => req('GET', `attendance/?from=${from}&to=${to}`),

  // Location
  sendLocation: (lat, lng, speed, heading, accuracy) => req('POST', 'driver/location/', {
    latitude: lat, longitude: lng,
    ...(speed != null ? { speed } : {}),
    ...(heading != null ? { heading } : {}),
    ...(accuracy != null ? { accuracy } : {}),
  }),

  // Schedule & Stops
  getTodaySchedule: () => req('GET', 'schedules/today/'),
  getScheduleByDate: (date) => req('GET', `schedules/by-date/${date}/`),
  updateStop: (stopId, status, skipReason = '') => req('PATCH', `stops/${stopId}/update/`, {
    status,
    ...(skipReason ? { skip_reason: skipReason } : {}),
  }),
  getStopPhotos: (stopId) => req('GET', `stops/${stopId}/photos/`),
  uploadStopPhoto: async (stopId, file) => {
    const fd = new FormData();
    fd.append('image', file);
    return upload(`stops/${stopId}/photos/`, fd);
  },

  // Crane
  startCrane: (truckId, stopId, notes) => req('POST', 'crane/start/', {
    ...(truckId ? { truck: truckId } : {}),
    ...(stopId ? { stop: stopId } : {}),
    ...(notes ? { notes } : {}),
  }),
  endCrane: (sessionId, notes) => req('POST', `crane/${sessionId}/end/`, { notes }),
  getCraneSessions: () => req('GET', 'crane/'),

  // Payroll & Documents
  getPayrolls: () => req('GET', 'payroll/'),
  getPayslips: () => req('GET', 'payslips/'),
  getDocuments: () => req('GET', 'documents/'),

  // Fix requests
  getFixRequests: () => req('GET', 'attendance-fix-requests/'),
  createFixRequest: (date, reason, clockIn, clockOut) => req('POST', 'attendance-fix-requests/', {
    date, reason,
    ...(clockIn ? { requested_clock_in: clockIn } : {}),
    ...(clockOut ? { requested_clock_out: clockOut } : {}),
  }),

  // Company
  getCompanySettings: () => req('GET', 'company/settings/'),
};

export default api;
