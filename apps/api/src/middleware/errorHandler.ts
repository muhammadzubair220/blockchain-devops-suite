import { Request, Response, NextFunction } from 'express';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { ZodError } from 'zod';

// Custom error class
export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Error response interface
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    stack?: string;
  };
  meta?: {
    timestamp: string;
    path: string;
    method: string;
  };
}

// Handle Prisma errors
const handlePrismaError = (error: PrismaClientKnownRequestError): AppError => {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      const field = error.meta?.target as string[] | undefined;
      const fieldName = field ? field[0] : 'field';
      return new AppError(
        `A record with this ${fieldName} already exists`,
        409,
        'DUPLICATE_ENTRY'
      );
    
    case 'P2025':
      // Record not found
      return new AppError(
        'The requested record was not found',
        404,
        'RECORD_NOT_FOUND'
      );
    
    case 'P2003':
      // Foreign key constraint violation
      return new AppError(
        'Cannot delete record due to related data',
        409,
        'FOREIGN_KEY_CONSTRAINT'
      );
    
    case 'P2014':
      // Required relation violation
      return new AppError(
        'The change you are trying to make would violate the required relation',
        400,
        'REQUIRED_RELATION_VIOLATION'
      );
    
    default:
      return new AppError(
        'Database operation failed',
        500,
        'DATABASE_ERROR'
      );
  }
};

// Handle Zod validation errors
const handleZodError = (error: ZodError): AppError => {
  const details = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message,
    code: err.code,
  }));

  return new AppError(
    'Validation failed',
    400,
    'VALIDATION_ERROR'
  );
};

// Handle JWT errors
const handleJWTError = (error: Error): AppError => {
  if (error.name === 'JsonWebTokenError') {
    return new AppError('Invalid token', 401, 'INVALID_TOKEN');
  }
  
  if (error.name === 'TokenExpiredError') {
    return new AppError('Token expired', 401, 'TOKEN_EXPIRED');
  }
  
  return new AppError('Authentication failed', 401, 'AUTH_ERROR');
};

// Send error response in development
const sendErrorDev = (err: AppError, req: Request, res: Response): void => {
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      code: err.code,
      message: err.message,
      stack: err.stack,
    },
    meta: {
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      method: req.method,
    },
  };

  res.status(err.statusCode).json(errorResponse);
};

// Send error response in production
const sendErrorProd = (err: AppError, req: Request, res: Response): void => {
  // Only send operational errors to client in production
  if (err.isOperational) {
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: req.originalUrl,
        method: req.method,
      },
    };

    res.status(err.statusCode).json(errorResponse);
  } else {
    // Log error for debugging
    console.error('ERROR 💥', err);

    // Send generic error message
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong!',
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: req.originalUrl,
        method: req.method,
      },
    };

    res.status(500).json(errorResponse);
  }
};

// Global error handling middleware
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = err as AppError;

  // Log error
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });

  // Handle specific error types
  if (err instanceof PrismaClientKnownRequestError) {
    error = handlePrismaError(err);
  } else if (err instanceof ZodError) {
    error = handleZodError(err);
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    error = handleJWTError(err);
  } else if (!(err instanceof AppError)) {
    // Convert unknown errors to AppError
    error = new AppError(
      process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong!',
      500,
      'INTERNAL_ERROR'
    );
    error.isOperational = false;
  }

  // Send error response
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, req, res);
  } else {
    sendErrorProd(error, req, res);
  }
};

// Async error wrapper
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 handler
export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(
    `Can't find ${req.originalUrl} on this server!`,
    404,
    'ENDPOINT_NOT_FOUND'
  );
  next(error);
};