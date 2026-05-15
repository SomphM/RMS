require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express    = require('express');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');
const { getPool }      = require('./db/pool');
const authRoutes      = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const movementRoutes  = require('./routes/movement');
const locationsRoutes = require('./routes/locations');
const adminRoutes     = require('./routes/admin');
const reportsRoutes   = require('./routes/reports');

const app  = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── Rate limit: login endpoint ────────────────────────────────────────────────
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again in 15 minutes.' },
});
app.use('/api/auth/login', loginLimiter);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/movement',  movementRoutes);
app.use('/api/locations', locationsRoutes);
app.use('/api/admin',     adminRoutes);
app.use('/api/reports',   reportsRoutes);

getPool()
  .then(() => console.log('Connected to SQL Server [RMS]'))
  .catch((err) => console.error('DB connection failed:', err.message));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'RMS Server', timestamp: new Date() });
});

app.listen(PORT, () => {
  console.log(`RMS Server running on port ${PORT}`);
});
