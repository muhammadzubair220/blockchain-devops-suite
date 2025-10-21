import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import compression from 'compression';
import morgan from 'morgan';
import { PrismaClient } from '@prisma/client';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

// Import routes
import authRoutes from './routes/auth';
import traditionalAuthRoutes from './routes/traditionalAuth';
import networkRoutes from './routes/networks';
import pipelineRoutes from './routes/pipelines';
import securityRoutes from './routes/security';
import deploymentRoutes from './routes/deployments';
import analyticsRoutes from './routes/analytics';
import healthRoutes from './routes/health';

// Import middleware
import { authenticate } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { validateApiKey } from './middleware/apiKey';

// Import services
import { setupWebSocket } from './services/websocketService';

// Environment variables
const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';
const API_VERSION = process.env.API_VERSION || 'v1';

// Initialize Prisma
const prisma = new PrismaClient();

// Create Express app
const app: Application = express();

// Create HTTP server
const server = createServer(app);

// Initialize Socket.IO
const io = new SocketIOServer(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Trust proxy (important for rate limiting behind load balancers)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "wss:", "ws:"],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = CORS_ORIGIN.split(',').map(o => o.trim());
    
    if (allowedOrigins.includes(origin) || NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Requested-With'],
}));

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging
if (NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Custom request logger middleware
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'development' ? 1000 : 100, // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP, please try again later.',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Stricter rate limiting for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 auth requests per windowMs
  message: {
    success: false,
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: 'Too many authentication attempts, please try again later.',
    },
  },
  skipSuccessfulRequests: true,
});

// Health check endpoint (before rate limiting)
app.use('/health', healthRoutes);

// API versioning
const apiRouter = express.Router();

// Apply rate limiting to API routes
apiRouter.use(limiter);

// API documentation endpoint
apiRouter.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      name: 'Ethereum DevOps Toolkit API',
      version: API_VERSION,
      description: 'RESTful API for Ethereum DevOps operations',
      documentation: `${req.protocol}://${req.get('host')}/api/${API_VERSION}/docs`,
      endpoints: {
        auth: '/auth',
        networks: '/networks',
        pipelines: '/pipelines',
        security: '/security',
        deployments: '/deployments',
        analytics: '/analytics',
      },
      websocket: {
        endpoint: `${req.protocol === 'https' ? 'wss' : 'ws'}://${req.get('host')}`,
        events: ['network-update', 'pipeline-status', 'security-alert'],
      },
    },
  });
});

// Authentication routes (with stricter rate limiting)
apiRouter.use('/auth', authLimiter, authRoutes);
apiRouter.use('/auth/traditional', authLimiter, traditionalAuthRoutes);

// Protected API routes
apiRouter.use('/networks', authenticate, networkRoutes);
apiRouter.use('/pipelines', authenticate, pipelineRoutes);
apiRouter.use('/security', authenticate, securityRoutes);
apiRouter.use('/deployments', authenticate, deploymentRoutes);
apiRouter.use('/analytics', authenticate, analyticsRoutes);

// Public API routes (with API key validation for external access)
const publicRouter = express.Router();
publicRouter.use('/networks/public', validateApiKey, networkRoutes);
publicRouter.use('/analytics/public', validateApiKey, analyticsRoutes);

// Mount routers
app.use(`/api/${API_VERSION}`, apiRouter);
app.use(`/api/${API_VERSION}/public`, publicRouter);

// WebSocket setup
setupWebSocket(io, prisma);

// 404 handler for API routes
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ENDPOINT_NOT_FOUND',
      message: `API endpoint ${req.originalUrl} not found`,
    },
  });
});

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      name: 'Ethereum DevOps Toolkit API',
      version: API_VERSION,
      status: 'running',
      timestamp: new Date().toISOString(),
      environment: NODE_ENV,
      api: {
        base_url: `${req.protocol}://${req.get('host')}/api/${API_VERSION}`,
        documentation: `${req.protocol}://${req.get('host')}/api/${API_VERSION}/docs`,
      },
    },
  });
});

// Global error handler (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  
  server.close(() => {
    console.log('HTTP server closed');
    
    prisma.$disconnect().then(() => {
      console.log('Database connection closed');
      process.exit(0);
    });
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  
  server.close(() => {
    console.log('HTTP server closed');
    
    prisma.$disconnect().then(() => {
      console.log('Database connection closed');
      process.exit(0);
    });
  });
});

// Unhandled promise rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Don't exit the process in production
  if (NODE_ENV !== 'production') {
    process.exit(1);
  }
});

// Uncaught exception handler
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Exit the process for uncaught exceptions
  process.exit(1);
});

export { app, server, io, prisma };