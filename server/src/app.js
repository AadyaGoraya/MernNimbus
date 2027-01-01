const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/appError');
const { generalLimiter } = require('./middleware/rateLimiter');

const app = express();

// Trust reverse proxy (Render / Vercel) so rate limiting uses real client IPs
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet());

// Cross-Origin Resource Sharing
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const allowedOrigins = new Set([
  clientUrl,
  'https://mern-nimbus.vercel.app',
  'https://aadyagoraya.github.io',
  ...extraOrigins,
]);

function isAllowedOrigin(origin) {
  if (!origin) return true; // mobile apps, curl, server-to-server
  if (allowedOrigins.has(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol === 'http:' && (hostname === 'localhost' || hostname === '127.0.0.1')) {
      return true;
    }
    if (protocol === 'https:' && /^mern-nimbus(-[a-z0-9-]+)?\.vercel\.app$/i.test(hostname)) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

// Body parser
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Global general rate limiter
app.use('/api', generalLimiter);

// Mount API v1 router
app.use('/api/v1', apiRoutes);

// Handle unhandled routes
app.all('*', (req, res, next) => {
  next(new AppError(`Cannot find ${req.originalUrl} on this server!`, 404));
});

// Central error handling middleware
app.use(errorHandler);

module.exports = app;
