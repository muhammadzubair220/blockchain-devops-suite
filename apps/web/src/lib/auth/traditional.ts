// Traditional authentication utilities and configuration
import { z } from 'zod';

// API endpoints
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Validation schemas
export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
  email: z.string().email('Invalid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      'Password must contain uppercase, lowercase, number, and special character'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      'Password must contain uppercase, lowercase, number, and special character'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 
      'Password must contain uppercase, lowercase, number, and special character'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Types
export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;
export type ForgotPasswordInput = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof ResetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;

export interface AuthResponse {
  success: boolean;
  data?: {
    token: string;
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
      avatar?: string;
      preferences: {
        theme: string;
        notifications: boolean;
        timezone: string;
      };
    };
  };
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar?: string;
  web3Address?: string;
  preferences: {
    theme: string;
    notifications: boolean;
    timezone: string;
  };
  createdAt: string;
  updatedAt: string;
}

// Authentication state interface
export interface TraditionalAuthState {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

// Initial authentication state
export const initialTraditionalAuthState: TraditionalAuthState = {
  isAuthenticated: false,
  user: null,
  token: null,
  isLoading: false,
  error: null,
};

// Local storage keys
export const TRADITIONAL_AUTH_STORAGE_KEYS = {
  TOKEN: 'eth_devops_traditional_token',
  USER: 'eth_devops_traditional_user',
  EXPIRES_AT: 'eth_devops_traditional_expires_at',
} as const;

// Token expiration time (24 hours)
export const TRADITIONAL_TOKEN_EXPIRATION_TIME = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Check if token is expired
export const isTraditionalTokenExpired = (expiresAt: string | null): boolean => {
  if (!expiresAt) return true;
  return Date.now() > parseInt(expiresAt);
};

// Clear authentication data from localStorage
export const clearTraditionalAuthData = (): void => {
  Object.values(TRADITIONAL_AUTH_STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
};

// Save authentication data to localStorage
export const saveTraditionalAuthData = (token: string, user: User): void => {
  const expiresAt = (Date.now() + TRADITIONAL_TOKEN_EXPIRATION_TIME).toString();
  
  localStorage.setItem(TRADITIONAL_AUTH_STORAGE_KEYS.TOKEN, token);
  localStorage.setItem(TRADITIONAL_AUTH_STORAGE_KEYS.USER, JSON.stringify(user));
  localStorage.setItem(TRADITIONAL_AUTH_STORAGE_KEYS.EXPIRES_AT, expiresAt);
};

// Load authentication data from localStorage
export const loadTraditionalAuthData = (): Partial<TraditionalAuthState> => {
  if (typeof window === 'undefined') return {};
  
  const token = localStorage.getItem(TRADITIONAL_AUTH_STORAGE_KEYS.TOKEN);
  const userStr = localStorage.getItem(TRADITIONAL_AUTH_STORAGE_KEYS.USER);
  const expiresAt = localStorage.getItem(TRADITIONAL_AUTH_STORAGE_KEYS.EXPIRES_AT);
  
  // Check if token is expired
  if (isTraditionalTokenExpired(expiresAt)) {
    clearTraditionalAuthData();
    return {};
  }
  
  let user: User | null = null;
  if (userStr) {
    try {
      user = JSON.parse(userStr);
    } catch (error) {
      console.error('Failed to parse user data:', error);
      clearTraditionalAuthData();
      return {};
    }
  }
  
  return {
    token,
    user,
    isAuthenticated: !!token && !!user,
  };
};

// API helper function
const apiRequest = async (endpoint: string, options: RequestInit = {}): Promise<any> => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };
  
  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };
  
  const response = await fetch(url, config);
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error?.message || 'Request failed');
  }
  
  return data;
};

// Authentication API functions
export const traditionalAuthAPI = {
  // Login with email and password
  login: async (credentials: LoginInput): Promise<AuthResponse> => {
    return apiRequest('/api/auth/traditional/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  // Register new user
  register: async (userData: RegisterInput): Promise<AuthResponse> => {
    return apiRequest('/api/auth/traditional/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  // Request password reset
  forgotPassword: async (data: ForgotPasswordInput): Promise<{ success: boolean; message: string }> => {
    return apiRequest('/api/auth/traditional/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Reset password with token
  resetPassword: async (data: ResetPasswordInput): Promise<{ success: boolean; message: string }> => {
    return apiRequest('/api/auth/traditional/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Change password (authenticated)
  changePassword: async (data: ChangePasswordInput, token: string): Promise<{ success: boolean; message: string }> => {
    return apiRequest('/api/auth/traditional/change-password', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
  },

  // Get current user profile
  getProfile: async (token: string): Promise<{ success: boolean; data: { user: User } }> => {
    return apiRequest('/api/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  },

  // Update user profile
  updateProfile: async (userData: Partial<User>, token: string): Promise<{ success: boolean; data: { user: User } }> => {
    return apiRequest('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(userData),
    });
  },

  // Logout
  logout: async (token: string): Promise<{ success: boolean; message: string }> => {
    return apiRequest('/api/auth/logout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  },

  // Verify email
  verifyEmail: async (token: string): Promise<{ success: boolean; message: string }> => {
    return apiRequest('/api/auth/traditional/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  },

  // Resend verification email
  resendVerification: async (email: string): Promise<{ success: boolean; message: string }> => {
    return apiRequest('/api/auth/traditional/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },
};

// Password strength checker
export const checkPasswordStrength = (password: string): {
  score: number;
  feedback: string[];
  isStrong: boolean;
} => {
  const feedback: string[] = [];
  let score = 0;

  // Length check
  if (password.length >= 8) {
    score += 1;
  } else {
    feedback.push('Use at least 8 characters');
  }

  // Uppercase check
  if (/[A-Z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include uppercase letters');
  }

  // Lowercase check
  if (/[a-z]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include lowercase letters');
  }

  // Number check
  if (/\d/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include numbers');
  }

  // Special character check
  if (/[@$!%*?&]/.test(password)) {
    score += 1;
  } else {
    feedback.push('Include special characters (@$!%*?&)');
  }

  // Length bonus
  if (password.length >= 12) {
    score += 1;
  }

  return {
    score,
    feedback,
    isStrong: score >= 4,
  };
};

// Email validation
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Generate avatar URL from email (using Gravatar)
export const generateAvatarUrl = (email: string, size: number = 80): string => {
  const crypto = require('crypto');
  const hash = crypto.createHash('md5').update(email.toLowerCase().trim()).digest('hex');
  return `https://www.gravatar.com/avatar/${hash}?s=${size}&d=identicon`;
};