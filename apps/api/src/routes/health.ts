import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { promisify } from 'util';
import { exec } from 'child_process';

const router = Router();
const prisma = new PrismaClient();
const execAsync = promisify(exec);

// Health check response interface
interface HealthCheck {
  status: 'healthy' | 'unhealthy' | 'degraded';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
  services: {
    database: ServiceHealth;
    redis?: ServiceHealth;
    external_apis?: ServiceHealth;
  };
  system: {
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
    cpu: {
      usage: number;
    };
    disk?: {
      used: number;
      total: number;
      percentage: number;
    };
  };
}

interface ServiceHealth {
  status: 'healthy' | 'unhealthy' | 'degraded';
  responseTime?: number;
  error?: string;
  details?: any;
}

// Check database health
const checkDatabase = async (): Promise<ServiceHealth> => {
  try {
    const startTime = Date.now();
    
    // Use simple pg connection for health check to avoid Prisma schema issues
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
    
    await pool.query('SELECT 1');
    await pool.end();
    
    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      responseTime,
    };
  } catch (error: any) {
    return {
      status: 'unhealthy',
      error: error.message,
    };
  }
};

// Check Redis health (if configured)
const checkRedis = async (): Promise<ServiceHealth | undefined> => {
  // This would check Redis connection if configured
  // For now, we'll skip it if not configured
  return undefined;
};

// Check external APIs health
const checkExternalAPIs = async (): Promise<ServiceHealth> => {
  try {
    // Check if we can reach external services (example: Ethereum RPC)
    const startTime = Date.now();
    
    // This is a placeholder - in real implementation, you'd check actual external services
    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      responseTime,
    };
  } catch (error: any) {
    return {
      status: 'degraded',
      error: error.message,
    };
  }
};

// Get system metrics
const getSystemMetrics = async () => {
  const memUsage = process.memoryUsage();
  
  let cpuUsage = 0;
  let diskInfo = undefined;

  try {
    // Get CPU usage (simplified)
    const cpuTimes = process.cpuUsage();
    cpuUsage = (cpuTimes.user + cpuTimes.system) / 1000000; // Convert to seconds
  } catch (error) {
    console.warn('Could not get CPU usage:', error);
  }

  try {
    // Get disk usage (Linux/Mac only)
    if (process.platform !== 'win32') {
      const { stdout } = await execAsync('df -h / | tail -1');
      const diskData = stdout.trim().split(/\s+/);
      if (diskData.length >= 5) {
        diskInfo = {
          used: parseInt(diskData[2]),
          total: parseInt(diskData[1]),
          percentage: parseInt(diskData[4].replace('%', '')),
        };
      }
    }
  } catch (error) {
    console.warn('Could not get disk usage:', error);
  }

  return {
    memory: {
      used: memUsage.heapUsed,
      total: memUsage.heapTotal,
      percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
    },
    cpu: {
      usage: cpuUsage,
    },
    disk: diskInfo,
  };
};

// Determine overall health status
const determineOverallStatus = (services: any): 'healthy' | 'unhealthy' | 'degraded' => {
  const statuses = Object.values(services).filter(Boolean).map((service: any) => service.status);
  
  if (statuses.includes('unhealthy')) {
    return 'unhealthy';
  }
  
  if (statuses.includes('degraded')) {
    return 'degraded';
  }
  
  return 'healthy';
};

/**
 * GET /health
 * Basic health check endpoint
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const startTime = Date.now();

    // Check all services
    const [database, redis, externalAPIs, systemMetrics] = await Promise.all([
      checkDatabase(),
      checkRedis(),
      checkExternalAPIs(),
      getSystemMetrics(),
    ]);

    const services = {
      database,
      ...(redis && { redis }),
      external_apis: externalAPIs,
    };

    const overallStatus = determineOverallStatus(services);
    const responseTime = Date.now() - startTime;

    const healthCheck: HealthCheck = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services,
      system: systemMetrics,
    };

    // Set appropriate HTTP status code
    const statusCode = overallStatus === 'healthy' ? 200 : 
                      overallStatus === 'degraded' ? 200 : 503;

    res.status(statusCode).json({
      success: overallStatus !== 'unhealthy',
      data: healthCheck,
      meta: {
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Health check error:', error);
    
    res.status(503).json({
      success: false,
      data: {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message,
      },
    });
  }
});

/**
 * GET /health/ready
 * Readiness probe for Kubernetes
 */
router.get('/ready', async (req: Request, res: Response) => {
  try {
    // Check if the application is ready to serve requests
    await prisma.$queryRaw`SELECT 1`;
    
    res.status(200).json({
      success: true,
      data: {
        status: 'ready',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    res.status(503).json({
      success: false,
      data: {
        status: 'not ready',
        timestamp: new Date().toISOString(),
        error: error.message,
      },
    });
  }
});

/**
 * GET /health/live
 * Liveness probe for Kubernetes
 */
router.get('/live', (req: Request, res: Response) => {
  // Simple liveness check - if the process is running, it's alive
  res.status(200).json({
    success: true,
    data: {
      status: 'alive',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  });
});

/**
 * GET /health/metrics
 * Prometheus-style metrics endpoint
 */
router.get('/metrics', async (req: Request, res: Response) => {
  try {
    const systemMetrics = await getSystemMetrics();
    
    // Generate Prometheus-style metrics
    const metrics = [
      `# HELP nodejs_heap_used_bytes Node.js heap used in bytes`,
      `# TYPE nodejs_heap_used_bytes gauge`,
      `nodejs_heap_used_bytes ${systemMetrics.memory.used}`,
      ``,
      `# HELP nodejs_heap_total_bytes Node.js heap total in bytes`,
      `# TYPE nodejs_heap_total_bytes gauge`,
      `nodejs_heap_total_bytes ${systemMetrics.memory.total}`,
      ``,
      `# HELP process_uptime_seconds Process uptime in seconds`,
      `# TYPE process_uptime_seconds counter`,
      `process_uptime_seconds ${process.uptime()}`,
      ``,
    ];

    res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(metrics.join('\n'));
  } catch (error: any) {
    res.status(500).send(`# Error generating metrics: ${error.message}`);
  }
});

export default router;