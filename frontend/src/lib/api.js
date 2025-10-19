import axios from 'axios';

const RAW = import.meta.env.VITE_API_URL;
const BASE_URL = (RAW ? RAW.replace(/\/+$/, '') : 'http://localhost:8000');
console.log('[API baseURL]', BASE_URL);

// helper: Date | 'YYYY-MM-DD' -> 'YYYY-MM-DD'
function toISODate(input) {
  if (!input) return null;
  if (typeof input === 'string') return input;
  const d = new Date(input);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function getWeekStartISO(d = new Date()) {
  const copy = new Date(d);
  // שבוע מתחיל ביום ראשון (0=Sunday)
  const day = copy.getDay();         // 0..6
  const diff = copy.getDate() - day; // אחורה לראשון
  copy.setDate(diff);
  copy.setHours(0, 0, 0, 0);
  // שימוש בפונקציה הקיימת toISODate
  return toISODate(copy);
}

export const http = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('ssp_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

http.interceptors.response.use(
  (r) => r,
  (err) => {
    console.group('[API ERROR]');
    console.log('message:', err?.message);
    console.log('code   :', err?.code);
    console.log('url    :', err?.config?.baseURL + err?.config?.url);
    console.log('status :', err?.response?.status);
    console.log('data   :', err?.response?.data);
    console.groupEnd();
    return Promise.reject(err);
  }
);


export const api = {
  // Auth
  login(email, password) {
    return http.post('/auth/login-email', { email, password }).then(r => r.data);
  },
  register(payload) {
    return http.post('/auth/register', {
      name: payload.name,
      email: payload.email,
      password: payload.password,
    }).then(r => r.data);
  },
  me() { return http.get('/users/me').then(r => r.data); },

 


  // Schedule
  getWeekSchedule(weekStart) {
    const week_start = toISODate(weekStart);
    return http.get('/schedule/week', { params: { week_start } }).then(r => r.data);
  },
  generateSchedule(payload) {
    const body = {
      week_start: toISODate(payload.week_start),
      start_hour: Number(payload.start_hour),
      end_hour: Number(payload.end_hour),
    };
    return http.post('/schedule/generate', body).then(r => r.data);
  },

  // Goals
  getGoals  : () => http.get('/goals').then(r => r.data),
  addGoal   : (payload) => http.post('/goals', payload).then(r => r.data),

  // Analytics
  getAnalyticsStats   : () => http.get('/analytics/stats').then(r => r.data),
  getAnalyticsWeekly  : (weekStart = new Date()) =>
  http.get('/analytics/weekly', {
    params: { week_start: getWeekStartISO(weekStart) }
  }).then(r => r.data),
  getAnalyticsCourses : () => http.get('/analytics/courses').then(r => r.data),

  // Users (you said you want this)
  getUserStatus: () => http.get('/users/status').then(r => r.data),

  // Study Sessions
  startStudySession     : (payload) => http.post('/study-sessions', payload).then(r => r.data),
  getActiveStudySession : () => http.get('/study-sessions/active').then(r => r.data),
  endStudySession       : (payload) => http.put('/study-sessions/end-active', payload).then(r => r.data),
  endStudySessionById   : (id, payload) => http.put(`/study-sessions/${id}/end`, payload).then(r => r.data),
  deleteStudySession    : (sessionId) => http.delete(`/study-sessions/${sessionId}`).then(r => r.data),
 
  //courses
  getCourses   : () => http.get('/courses').then(r => r.data),
  createCourse : (payload) => http.post('/courses', payload).then(r => r.data),
  updateCourse : (id, payload) => http.put(`/courses/${id}`, payload).then(r => r.data),
  deleteCourse : (id) => http.delete(`/courses/${id}`).then(() => true),

  //Tasks
  getTasks   : () => http.get('/tasks').then(r => r.data),
  addTask    : (payload) => http.post('/tasks', payload).then(r => r.data),
  updateTask : (id, payload) => http.put(`/tasks/${id}`, payload).then(r => r.data),
  deleteTask : (id) => http.delete(`/tasks/${id}`).then(() => true),


  
};
