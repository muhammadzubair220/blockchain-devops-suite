import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import {
  generateToken,
  verifyWeb3Signature,
  generateNonce,
  storeNonce,
  validateNonce,
  checkAuthRateLimit,
  resetAuthAttempts,
  authenticate
} from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const NonceRequestSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address')
});

const VerifyRequestSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  signature: z.string().min(1, 'Signature is required'),
  message: z.string().min(1, 'Message is required')
});

// Helper function to extract nonce from message
const extractNonceFromMessage = (message: string): string | null => {
  const nonceMatch = message.match(/Nonce: ([a-zA-Z0-9]+)/);
  return nonceMatch ? nonceMatch[1] : null;
};

// Helper function to extract address from message
const extractAddressFromMessage = (message: string): string | null => {
  const addressMatch = message.match(/Wallet address: (0x[a-fA-F0-9]{40})/);
  return addressMatch ? addressMatch[1] : null;
};

/**
 * POST /api/auth/nonce
 * Request a nonce for Web3 authentication
 */
router.post('/nonce', async (req: Request, res: Response) => {
  try {
    const { address } = NonceRequestSchema.parse(req.body);
    const normalizedAddress = address.toLowerCase();

    // Check rate limiting
    if (!checkAuthRateLimit(normalizedAddress)) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.'
        }
      });
    }

    // Generate and store nonce
    const nonce = generateNonce();
    storeNonce(normalizedAddress, nonce);

    res.json({
      success: true,
      data: {
        nonce,
        message: `Please sign this message to authenticate with Ethereum DevOps Toolkit. Nonce: ${nonce}`
      }
    });
  } catch (error: any) {
    console.error('Nonce generation error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.errors
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'NONCE_ERROR',
        message: 'Failed to generate nonce'
      }
    });
  }
});

/**
 * POST /api/auth/verify
 * Verify Web3 signature and authenticate user
 */
router.post('/verify', async (req: Request, res: Response) => {
  try {
    const { address, signature, message } = VerifyRequestSchema.parse(req.body);
    const normalizedAddress = address.toLowerCase();

    // Check rate limiting
    if (!checkAuthRateLimit(normalizedAddress)) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts. Please try again later.'
        }
      });
    }

    // Extract nonce and address from message
    const nonce = extractNonceFromMessage(message);
    const messageAddress = extractAddressFromMessage(message);

    if (!nonce) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_MESSAGE',
          message: 'Message does not contain a valid nonce'
        }
      });
    }

    if (!messageAddress || messageAddress.toLowerCase() !== normalizedAddress) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'ADDRESS_MISMATCH',
          message: 'Address in message does not match provided address'
        }
      });
    }

    // Validate nonce
    if (!validateNonce(normalizedAddress, nonce)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_NONCE',
          message: 'Invalid or expired nonce'
        }
      });
    }

    // Verify signature
    const isValidSignature = await verifyWeb3Signature(message, signature, address);
    if (!isValidSignature) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_SIGNATURE',
          message: 'Invalid signature'
        }
      });
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { web3Address: normalizedAddress }
    });

    if (!user) {
      // Create new user
      user = await prisma.user.create({
        data: {
          email: `${normalizedAddress}@web3.local`, // Placeholder email
          name: `User ${address.slice(0, 6)}...${address.slice(-4)}`,
          web3Address: normalizedAddress,
          role: 'DEVELOPER', // Default role
          theme: 'light',
          notifications: true,
          timezone: 'UTC'
        }
      });
    }

    // Generate JWT token
    const token = generateToken(user.id, normalizedAddress, user.role);

    // Reset auth attempts on successful authentication
    resetAuthAttempts(normalizedAddress);

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          address: user.web3Address,
          name: user.name,
          role: user.role,
          email: user.email,
          preferences: {
            theme: user.theme,
            notifications: user.notifications,
            timezone: user.timezone
          }
        }
      }
    });
  } catch (error: any) {
    console.error('Authentication error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.errors
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: 'Authentication failed'
      }
    });
  }
});

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'NOT_AUTHENTICATED',
          message: 'Authentication required'
        }
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        web3Address: true,
        avatar: true,
        theme: true,
        notifications: true,
        timezone: true,
        createdAt: true,
        updatedAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found'
        }
      });
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          address: user.web3Address,
          avatar: user.avatar,
          preferences: {
            theme: user.theme,
            notifications: user.notifications,
            timezone: user.timezone
          },
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        }
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'PROFILE_ERROR',
        message: 'Failed to get user profile'
      }
    });
  }
});

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'NOT_AUTHENTICATED',
          message: 'Authentication required'
        }
      });
    }

    const UpdateProfileSchema = z.object({
      name: z.string().min(1).max(100).optional(),
      email: z.string().email().optional(),
      avatar: z.string().url().optional(),
      preferences: z.object({
        theme: z.enum(['light', 'dark']).optional(),
        notifications: z.boolean().optional(),
        timezone: z.string().optional()
      }).optional()
    });

    const updateData = UpdateProfileSchema.parse(req.body);

    // Prepare update object
    const prismaUpdateData: any = {};
    
    if (updateData.name) prismaUpdateData.name = updateData.name;
    if (updateData.email) prismaUpdateData.email = updateData.email;
    if (updateData.avatar) prismaUpdateData.avatar = updateData.avatar;
    if (updateData.preferences?.theme) prismaUpdateData.theme = updateData.preferences.theme;
    if (updateData.preferences?.notifications !== undefined) {
      prismaUpdateData.notifications = updateData.preferences.notifications;
    }
    if (updateData.preferences?.timezone) prismaUpdateData.timezone = updateData.preferences.timezone;

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: prismaUpdateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        web3Address: true,
        avatar: true,
        theme: true,
        notifications: true,
        timezone: true,
        updatedAt: true
      }
    });

    res.json({
      success: true,
      data: {
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          name: updatedUser.name,
          role: updatedUser.role,
          address: updatedUser.web3Address,
          avatar: updatedUser.avatar,
          preferences: {
            theme: updatedUser.theme,
            notifications: updatedUser.notifications,
            timezone: updatedUser.timezone
          },
          updatedAt: updatedUser.updatedAt
        }
      }
    });
  } catch (error: any) {
    console.error('Update profile error:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details: error.errors
        }
      });
    }

    res.status(500).json({
      success: false,
      error: {
        code: 'PROFILE_UPDATE_ERROR',
        message: 'Failed to update profile'
      }
    });
  }
});

/**
 * POST /api/auth/logout
 * Logout user (client-side token removal)
 */
router.post('/logout', authenticate, async (req: Request, res: Response) => {
  // In a JWT-based system, logout is primarily handled client-side
  // by removing the token. We could implement a token blacklist here
  // if needed for additional security.
  
  res.json({
    success: true,
    data: {
      message: 'Logged out successfully'
    }
  });
});

export default router;