import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

// Extend Request interface to include requestId
declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      startTime?: number;
    }
  }
}

// Request logging middleware
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  // Generate unique request ID
  req.requestId = uuidv4();
  req.startTime = Date.now();

  // Add request ID to response headers
  res.setHeader('X-Request-ID', req.requestId);

  // Log request start
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - Request ID: ${req.requestId}`);

  // Log additional request details in development
  if (process.env.NODE_ENV === 'development') {
    console.log('Request Details:', {
      requestId: req.requestId,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      contentType: req.get('Content-Type'),
      contentLength: req.get('Content-Length'),
      headers: {
        authorization: req.get('Authorization') ? '[REDACTED]' : undefined,
        'x-api-key': req.get('X-API-Key') ? '[REDACTED]' : undefined,
      },
    });
  }

  // Override res.json to log response
  const originalJson = res.json;
  res.json = function(body: any) {
    const responseTime = req.startTime ? Date.now() - req.startTime : 0;
    
    // Log response
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${responseTime}ms - Request ID: ${req.requestId}`);
    
    // Log response details in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Response Details:', {
        requestId: req.requestId,
        statusCode: res.statusCode,
        responseTime: `${responseTime}ms`,
        contentLength: JSON.stringify(body).length,
        success: body?.success,
        errorCode: body?.error?.code,
      });
    }

    return originalJson.call(this, body);
  };

  next();
};

// Performance monitoring middleware
export const performanceMonitor = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const duration = Number(endTime - startTime) / 1000000; // Convert to milliseconds

    // Log slow requests
    if (duration > 1000) { // Log requests taking more than 1 second
      console.warn(`Slow Request: ${req.method} ${req.originalUrl} took ${duration.toFixed(2)}ms`);
    }

    // Add performance headers
    res.setHeader('X-Response-Time', `${duration.toFixed(2)}ms`);
  });

  next();
};

// Request size monitoring
export const requestSizeMonitor = (req: Request, res: Response, next: NextFunction): void => {
  const contentLength = req.get('Content-Length');
  
  if (contentLength) {
    const sizeInMB = parseInt(contentLength) / (1024 * 1024);
    
    // Log large requests
    if (sizeInMB > 5) { // Log requests larger than 5MB
      console.warn(`Large Request: ${req.method} ${req.originalUrl} - Size: ${sizeInMB.toFixed(2)}MB`);
    }
  }

  next();
};

// Security headers middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  // Remove sensitive headers
  res.removeHeader('X-Powered-By');
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Add HSTS header in production
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  next();
};

// API versioning middleware
export const apiVersioning = (req: Request, res: Response, next: NextFunction): void => {
  // Extract version from URL or headers
  const urlVersion = req.originalUrl.match(/\/api\/v(\d+)\//)?.[1];
  const headerVersion = req.get('API-Version');
  
  const version = urlVersion || headerVersion || '1';
  
  // Add version to request object
  (req as any).apiVersion = version;
  
  // Add version to response headers
  res.setHeader('API-Version', version);
  
  next();
};

// Request correlation middleware for distributed tracing
export const correlationId = (req: Request, res: Response, next: NextFunction): void => {
  // Get correlation ID from headers or generate new one
  const correlationId = req.get('X-Correlation-ID') || req.requestId || uuidv4();
  
  // Add to request object
  (req as any).correlationId = correlationId;
  
  // Add to response headers
  res.setHeader('X-Correlation-ID', correlationId);
  
  next();
};