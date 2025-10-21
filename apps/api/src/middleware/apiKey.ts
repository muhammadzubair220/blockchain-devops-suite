import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Extend Request interface to include apiKey info
declare global {
  namespace Express {
    interface Request {
      apiKey?: {
        id: string;
        name: string;
        permissions: string[];
        rateLimit: number;
      };
    }
  }
}

// API Key validation middleware
export const validateApiKey = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const apiKey = req.get('X-API-Key') || req.query.api_key as string;

    if (!apiKey) {
      res.status(401).json({
        success: false,
        error: {
          code: 'API_KEY_REQUIRED',
          message: 'API key is required for this endpoint'
        }
      });
      return;
    }

    // Hash the provided API key for comparison
    const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');

    // Find API key in database
    const apiKeyRecord = await prisma.apiKey.findUnique({
      where: { 
        hashedKey,
        isActive: true,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true
          }
        }
      }
    });

    if (!apiKeyRecord) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_API_KEY',
          message: 'Invalid or expired API key'
        }
      });
      return;
    }

    // Update last used timestamp
    await prisma.apiKey.update({
      where: { id: apiKeyRecord.id },
      data: { 
        lastUsedAt: new Date(),
        usageCount: {
          increment: 1
        }
      }
    });

    // Add API key info to request
    req.apiKey = {
      id: apiKeyRecord.id,
      name: apiKeyRecord.name,
      permissions: apiKeyRecord.permissions,
      rateLimit: apiKeyRecord.rateLimit
    };

    // Add user info to request (similar to authentication)
    req.user = {
      id: apiKeyRecord.user.id,
      address: '', // API keys don't have addresses
      role: apiKeyRecord.user.role
    };

    next();
  } catch (error) {
    console.error('API key validation error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'API_KEY_VALIDATION_ERROR',
        message: 'Failed to validate API key'
      }
    });
  }
};

// Permission check middleware factory
export const requirePermission = (permission: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.apiKey) {
      res.status(401).json({
        success: false,
        error: {
          code: 'API_KEY_REQUIRED',
          message: 'API key authentication required'
        }
      });
      return;
    }

    if (!req.apiKey.permissions.includes(permission) && !req.apiKey.permissions.includes('*')) {
      res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: `Permission '${permission}' required for this endpoint`
        }
      });
      return;
    }

    next();
  };
};

// API key rate limiting middleware
export const apiKeyRateLimit = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.apiKey) {
    next();
    return;
  }

  // This is a simplified rate limiting implementation
  // In production, you would use Redis or a similar store
  const rateLimitKey = `api_key_${req.apiKey.id}`;
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window

  // Get current usage from memory (in production, use Redis)
  const usage = (global as any).apiKeyUsage || {};
  const keyUsage = usage[rateLimitKey] || { count: 0, resetTime: now + windowMs };

  // Reset if window has passed
  if (now > keyUsage.resetTime) {
    keyUsage.count = 0;
    keyUsage.resetTime = now + windowMs;
  }

  // Check rate limit
  if (keyUsage.count >= req.apiKey.rateLimit) {
    res.status(429).json({
      success: false,
      error: {
        code: 'API_KEY_RATE_LIMIT_EXCEEDED',
        message: 'API key rate limit exceeded'
      }
    });
    return;
  }

  // Increment usage
  keyUsage.count++;
  usage[rateLimitKey] = keyUsage;
  (global as any).apiKeyUsage = usage;

  // Add rate limit headers
  res.setHeader('X-RateLimit-Limit', req.apiKey.rateLimit.toString());
  res.setHeader('X-RateLimit-Remaining', (req.apiKey.rateLimit - keyUsage.count).toString());
  res.setHeader('X-RateLimit-Reset', new Date(keyUsage.resetTime).toISOString());

  next();
};

// Generate API key utility
export const generateApiKey = (): { key: string; hashedKey: string } => {
  const key = `edt_${crypto.randomBytes(32).toString('hex')}`;
  const hashedKey = crypto.createHash('sha256').update(key).digest('hex');
  
  return { key, hashedKey };
};