const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '.env.development') });

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const app = express();
const pool = require('./db');
const logAudit = require('./utils/logAudit');
const PORT = process.env.PORT || 5000;
const bcrypt = require('bcrypt');
const SALT_ROUNDS = 10;
const jwt = require('jsonwebtoken');
const util = require('util');
const verifyAsync = util.promisify(jwt.verify);
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';
const { authenticateToken, requireRole } = require('./authMiddleware');

const loginAttempts = new Map();
const BASE_DELAY_MS = 500;
const MAX_DELAY_MS = 10 * 1000;
const RESET_DELAY_MS = 10 * 60 * 1000;

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    // console.log('CORS check - Origin:', origin);
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    } else {
      return callback(new Error('CORS not allowed from origin: ' + origin));
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

app.use((req, res, next) => {
  res.on('finish', async () => {
    if (req.user) {
      const ipAddress = req.headers['x-forwarded-for'] || req.ip;
      try {
        await logAudit({
          userId: req.user.id,
          username: req.user.username,
          endpoint: req.originalUrl,
          method: req.method,
          action: `auto_${req.method.toLowerCase()}`,
          details: { statusCode: res.statusCode },
          ipAddress
        });
      } catch (err) {
        console.error('Global audit logging failed:', err);
      }
    }
  });
  next();
});

app.use('/api/patients', require('./routes/patients'));
app.use('/api/prescriptions', require('./routes/prescriptions'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/superadmin', require('./routes/superadmin'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api', require('./routes/profile'));

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from Node.js backend!' });
});

app.get('/api/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json(result.rows[0]);
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});

app.post('/api/users', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Missing fields' });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await pool.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, created_at',
      [username, email, hashedPassword]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Insert error:', err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, username, email, created_at FROM users');
    res.json(result.rows);
  } catch (err) {
    console.error('Query error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const ipAddress = req.headers['x-forwarded-for'] || req.ip;
  const now = Date.now();

  let attemptInfo = loginAttempts.get(ipAddress) || { count: 0, lastAttempt: 0 };
  if (now - attemptInfo.lastAttempt > RESET_DELAY_MS) {
    attemptInfo = { count: 0, lastAttempt: 0 };
  }

  try {
    await logAudit({
      userId: null,
      username,
      endpoint: req.originalUrl,
      method: req.method,
      action: `auto_${req.method.toLowerCase()}`,
      details: { statusCode: null, action: "Attempting login", delay_ms: 0 },
      ipAddress
    });
  } catch (err) {
    console.error('Login logging failed:', err);
  }

  try {
    const result = await pool.query(
      `SELECT 
        u.id, u.username, u.password_hash, u.role, u.practice_id, 
        p.practice_name, u.archived_at, u.dark_mode
      FROM users u
      LEFT JOIN practices p ON u.practice_id = p.id
      WHERE LOWER(u.username) = LOWER($1)`,
      [username]
    );

    const user = result.rows[0];

    if (!user || user.archived_at !== null) {
      attemptInfo.count++;
      attemptInfo.lastAttempt = now;
      loginAttempts.set(ipAddress, attemptInfo);

      const delay = Math.min(BASE_DELAY_MS * (2 ** (attemptInfo.count - 1)), MAX_DELAY_MS);
      await new Promise(resolve => setTimeout(resolve, delay));

      await logAudit({
        userId: user ? user.id : null,
        username,
        endpoint: req.originalUrl,
        method: req.method,
        action: `auto_${req.method.toLowerCase()}`,
        details: { statusCode: 401, action: user ? "Login failed, user archived." : "Login failed, user not found.", delay_ms: delay },
        ipAddress
      });

      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      attemptInfo.count++;
      attemptInfo.lastAttempt = now;
      loginAttempts.set(ipAddress, attemptInfo);

      const delay = Math.min(BASE_DELAY_MS * (2 ** (attemptInfo.count - 1)), MAX_DELAY_MS);
      await new Promise(resolve => setTimeout(resolve, delay));

      await logAudit({
        userId: user.id,
        username: user.username,
        endpoint: req.originalUrl,
        method: req.method,
        action: `auto_${req.method.toLowerCase()}`,
        details: { statusCode: 401, action: "Login failed, bad password.", delay_ms: delay },
        ipAddress
      });

      return res.status(401).json({ error: 'Invalid credentials' });
    }

    loginAttempts.delete(ipAddress);

    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
      practice_id: user.practice_id,
      practice_name: user.practice_name,
      dark_mode: user.dark_mode
    };

    const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '120m' });
    const refreshToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    console.log(`Setting refresh cookie for user: ${user.username}`);

    res
      .cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'None',
        maxAge: 7 * 24 * 60 * 60 * 1000
      })
      .json({ token: accessToken });

    await logAudit({
      userId: user.id,
      username: user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: `auto_${req.method.toLowerCase()}`,
      details: { statusCode: 200, action: "Login successful.", delay_ms: 0 },
      ipAddress
    });

  } catch (err) {
    attemptInfo.count++;
    attemptInfo.lastAttempt = now;
    loginAttempts.set(ipAddress, attemptInfo);

    const delay = Math.min(BASE_DELAY_MS * (2 ** (attemptInfo.count - 1)), MAX_DELAY_MS);
    await new Promise(resolve => setTimeout(resolve, delay));

    await logAudit({
      userId: null,
      username,
      endpoint: req.originalUrl,
      method: req.method,
      action: `auto_${req.method.toLowerCase()}`,
      details: { statusCode: 500, action: "Login failed, exception occurred.", delay_ms: delay },
      ipAddress
    });

    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.post('/api/refresh', async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    console.log("Refresh endpoint called. Cookie token:", token);

    if (!token) return res.sendStatus(401);

    const user = await verifyAsync(token, JWT_SECRET);

    const newAccessToken = jwt.sign({
      id: user.id,
      username: user.username,
      role: user.role,
      practice_id: user.practice_id,
      practice_name: user.practice_name,
      dark_mode: user.dark_mode
    }, JWT_SECRET, { expiresIn: '15m' });

    res.cookie('refreshToken', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'Lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const ipAddress = req.headers['x-forwarded-for'] || req.ip;
    await logAudit({
      userId: user.id,
      username: user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: `auto_${req.method.toLowerCase()}`,
      details: { statusCode: 200, "action": "Token refreshed" },
      ipAddress
    });

    res.json({ token: newAccessToken });
  } catch (err) {
    console.error('Refresh failed:', err);
    return res.sendStatus(403);
  }
});

app.post('/api/logout', async (req, res) => {
  res.clearCookie('refreshToken');

  const ipAddress = req.headers['x-forwarded-for'] || req.ip;
  if (req.user) {
    try {
      await logAudit({
        userId: req.user.id,
        username: req.user.username,
        endpoint: req.originalUrl,
        method: req.method,
        action: `auto_${req.method.toLowerCase()}`,
        details: { statusCode: res.statusCode, "action": "Logout" },
        ipAddress
      });
    } catch (err) {
      console.error('Logout logging failed:', err);
    }
  } else {
    try {
      await logAudit({
        userId: null,
        username: null,
        endpoint: req.originalUrl,
        method: req.method,
        action: `auto_${req.method.toLowerCase()}`,
        details: { statusCode: res.statusCode, "action": "Logout (no session)" },
        ipAddress
      });
    } catch (err) {
      console.error('Logout logging failed:', err);
    }
  }

  res.json({ message: 'Logged out' });
});

app.get('/api/users/doctors-in-practice', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, first_name, last_name FROM users WHERE role = 'doctor' AND practice_id = $1`,
      [req.user.practice_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch doctors failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = app;
