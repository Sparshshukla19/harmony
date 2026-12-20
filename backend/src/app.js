import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Behind Render/Netlify/etc. the real client IP arrives via X-Forwarded-For; needed for rate limiting.
app.set('trust proxy', env.trustProxy);

// The frontend (:5173) loads audio/images from this API (:5000), a different origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(
  cors({
    origin(origin, callback) {
      // No Origin header = curl, server-to-server, or same-origin
      if (!origin) return callback(null, true);
      // Dev convenience: if no origins are configured, allow everything outside production
      if (!env.corsOrigins.length && !env.isProd) return callback(null, true);
      return callback(null, env.corsOrigins.includes(origin));
    },
    // Lets the browser read these headers on cross-origin media/fetch responses
    exposedHeaders: ['Content-Range', 'Accept-Ranges', 'Content-Length'],
  })
);

if (!env.isProd) app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;