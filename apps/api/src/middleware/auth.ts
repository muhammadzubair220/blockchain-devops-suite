import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { verifyMessage } from 'viem';

const prisma = new PrismaClient();

// JWT secret (should be in environment variables)
const JWT_SECRET = process.env.JWT_SECRET || (() => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'dev-jwt-secret-change-in-production';
})();
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        address: string;
        role: string;
      };
    }
  }
}

// Interface for JWT payload
interface JWTPayload {
  userId: string;
  address: string;
  role: string;
  iat: number;
  exp: number;
}

// Generate JWT token
export const generateToken = (userId: string, address: string, role: string): string => {
  return jwt.sign(
    { userId, address, role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// Verify JWT token
export const verifyToken = (token: string): JWTPayload | null => {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (error) {
    return null;
  }
};

// Authentication middleware
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: {
          code: 'MISSING_TOKEN',
          message: 'Authorization token is required'
        }
      });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const payload = verifyToken(token);

    if (!payload) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired token'
        }
      });
      return;
    }

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        web3Address: true,
        role: true,
        name: true,
        email: true
      }
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        }
      });
      return;
    }

    // Verify the address matches
    if (user.web3Address?.toLowerCase() !== payload.address.toLowerCase()) {
      res.status(401).json({
        success: false,
        error: {
          code: 'ADDRESS_MISMATCH',
          message: 'Token address does not match user address'
        }
      });
      return;
    }

    // Add user to request object
    req.user = {
      id: user.id,
      address: payload.address,
      role: user.role
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: 'Internal authentication error'
      }
    });
  }
};

// Authorization middleware factory
export const authorize = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'NOT_AUTHENTICATED',
          message: 'Authentication required'
        }
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: {
          code: 'INSUFFICIENT_PERMISSIONS',
          message: 'Insufficient permissions for this action'
        }
      });
      return;
    }

    next();
  };
};

// Verify Web3 signature
export const verifyWeb3Signature = async (
  message: string,
  signature: string,
  address: string
): Promise<boolean> => {
  try {
    return await verifyMessage({
      address: address as `0x${string}`,
      message,
      signature: signature as `0x${string}`,
    });
  } catch (error) {
    console.error('Signature verification failed:', error);
    return false;
  }
};

// Generate random nonce
export const generateNonce = (): string => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};

// Nonce storage (in production, use Redis or database)
const nonceStore = new Map<string, { nonce: string; timestamp: number }>();
const NONCE_EXPIRY = 5 * 60 * 1000; // 5 minutes

// Store nonce for address
export const storeNonce = (address: string, nonce: string): void => {
  nonceStore.set(address.toLowerCase(), {
    nonce,
    timestamp: Date.now()
  });
};

// Get and validate nonce
export const validateNonce = (address: string, nonce: string): boolean => {
  const stored = nonceStore.get(address.toLowerCase());
  
  if (!stored) {
    return false;
  }

  // Check if nonce has expired
  if (Date.now() - stored.timestamp > NONCE_EXPIRY) {
    nonceStore.delete(address.toLowerCase());
    return false;
  }

  // Check if nonce matches
  if (stored.nonce !== nonce) {
    return false;
  }

  // Remove nonce after successful validation (one-time use)
  nonceStore.delete(address.toLowerCase());
  return true;
};

// Clean expired nonces (should be called periodically)
export const cleanExpiredNonces = (): void => {
  const now = Date.now();
  for (const [address, data] of nonceStore.entries()) {
    if (now - data.timestamp > NONCE_EXPIRY) {
      nonceStore.delete(address);
    }
  }
};

// Start nonce cleanup interval
setInterval(cleanExpiredNonces, 60000); // Clean every minute

// Rate limiting for authentication attempts
const authAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_AUTH_ATTEMPTS = 5;
const AUTH_WINDOW = 15 * 60 * 1000; // 15 minutes

export const checkAuthRateLimit = (address: string): boolean => {
  const now = Date.now();
  const attempts = authAttempts.get(address.toLowerCase());

  if (!attempts) {
    authAttempts.set(address.toLowerCase(), { count: 1, lastAttempt: now });
    return true;
  }

  // Reset if window has passed
  if (now - attempts.lastAttempt > AUTH_WINDOW) {
    authAttempts.set(address.toLowerCase(), { count: 1, lastAttempt: now });
    return true;
  }

  // Check if limit exceeded
  if (attempts.count >= MAX_AUTH_ATTEMPTS) {
    return false;
  }

  // Increment attempt count
  attempts.count++;
  attempts.lastAttempt = now;
  return true;
};

// Reset auth attempts for address
export const resetAuthAttempts = (address: string): void => {
  authAttempts.delete(address.toLowerCase());
};