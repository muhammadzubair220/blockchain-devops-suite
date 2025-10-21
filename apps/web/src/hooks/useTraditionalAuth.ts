import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import {
  TraditionalAuthState,
  initialTraditionalAuthState,
  LoginInput,
  RegisterInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  ChangePasswordInput,
  User,
  traditionalAuthAPI,
  saveTraditionalAuthData,
  loadTraditionalAuthData,
  clearTraditionalAuthData,
} from '../lib/auth/traditional';

export const useTraditionalAuth = () => {
  const [authState, setAuthState] = useState<TraditionalAuthState>(initialTraditionalAuthState);

  // Load authentication state from localStorage on mount
  useEffect(() => {
    const savedAuth = loadTraditionalAuthData();
    if (savedAuth.token && savedAuth.user) {
      setAuthState(prev => ({
        ...prev,
        ...savedAuth,
        isAuthenticated: true,
      }));
    }
  }, []);

  // Set loading state
  const setLoading = useCallback((loading: boolean) => {
    setAuthState(prev => ({ ...prev, isLoading: loading }));
  }, []);

  // Set error state
  const setError = useCallback((error: string | null) => {
    setAuthState(prev => ({ ...prev, error }));
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  // Login with email and password
  const login = useCallback(async (credentials: LoginInput): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.login(credentials);

      if (response.success && response.data) {
        const { token, user } = response.data;

        // Save authentication data
        saveTraditionalAuthData(token, user);

        // Update state
        setAuthState(prev => ({
          ...prev,
          isAuthenticated: true,
          user,
          token,
          isLoading: false,
          error: null,
        }));

        toast.success(`Welcome back, ${user.name}!`);
      } else {
        throw new Error(response.error?.message || 'Login failed');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Login failed';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  // Register new user
  const register = useCallback(async (userData: RegisterInput): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.register(userData);

      if (response.success && response.data) {
        const { token, user } = response.data;

        // Save authentication data
        saveTraditionalAuthData(token, user);

        // Update state
        setAuthState(prev => ({
          ...prev,
          isAuthenticated: true,
          user,
          token,
          isLoading: false,
          error: null,
        }));

        toast.success(`Welcome to Ethereum DevOps Toolkit, ${user.name}!`);
      } else {
        throw new Error(response.error?.message || 'Registration failed');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Registration failed';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  // Request password reset
  const forgotPassword = useCallback(async (data: ForgotPasswordInput): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.forgotPassword(data);

      if (response.success) {
        toast.success('Password reset email sent! Check your inbox.');
      } else {
        throw new Error('Failed to send password reset email');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to send password reset email';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  // Reset password with token
  const resetPassword = useCallback(async (data: ResetPasswordInput): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.resetPassword(data);

      if (response.success) {
        toast.success('Password reset successfully! You can now log in with your new password.');
      } else {
        throw new Error('Failed to reset password');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to reset password';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  // Change password (authenticated user)
  const changePassword = useCallback(async (data: ChangePasswordInput): Promise<void> => {
    if (!authState.token) {
      throw new Error('Not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.changePassword(data, authState.token);

      if (response.success) {
        toast.success('Password changed successfully!');
      } else {
        throw new Error('Failed to change password');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to change password';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [authState.token, setLoading, setError]);

  // Get user profile
  const getUserProfile = useCallback(async (): Promise<User | null> => {
    if (!authState.token) return null;

    try {
      const response = await traditionalAuthAPI.getProfile(authState.token);
      
      if (response.success && response.data) {
        const { user } = response.data;
        
        // Update user in state
        setAuthState(prev => ({
          ...prev,
          user,
        }));
        
        return user;
      }
      
      return null;
    } catch (error: any) {
      console.error('Error getting user profile:', error);
      
      // If token is invalid, clear auth data
      if (error.message.includes('token') || error.message.includes('unauthorized')) {
        clearTraditionalAuthData();
        setAuthState(initialTraditionalAuthState);
      }
      
      return null;
    }
  }, [authState.token]);

  // Update user profile
  const updateProfile = useCallback(async (userData: Partial<User>): Promise<void> => {
    if (!authState.token) {
      throw new Error('Not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.updateProfile(userData, authState.token);

      if (response.success && response.data) {
        const { user } = response.data;

        // Update user in localStorage
        if (authState.token) {
          saveTraditionalAuthData(authState.token, user);
        }

        // Update state
        setAuthState(prev => ({
          ...prev,
          user,
        }));

        toast.success('Profile updated successfully!');
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to update profile';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [authState.token, setLoading, setError]);

  // Logout
  const logout = useCallback(async (): Promise<void> => {
    try {
      if (authState.token) {
        await traditionalAuthAPI.logout(authState.token);
      }
    } catch (error) {
      console.error('Logout API error:', error);
      // Continue with logout even if API call fails
    } finally {
      // Clear authentication data
      clearTraditionalAuthData();

      // Reset state
      setAuthState(initialTraditionalAuthState);

      toast.success('Logged out successfully');
    }
  }, [authState.token]);

  // Check authentication status
  const checkAuthStatus = useCallback(async (): Promise<boolean> => {
    if (!authState.token) return false;

    try {
      const user = await getUserProfile();
      return !!user;
    } catch (error) {
      console.error('Error checking auth status:', error);
      return false;
    }
  }, [authState.token, getUserProfile]);

  // Verify email
  const verifyEmail = useCallback(async (token: string): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.verifyEmail(token);

      if (response.success) {
        toast.success('Email verified successfully!');
        
        // Refresh user profile to get updated verification status
        await getUserProfile();
      } else {
        throw new Error('Failed to verify email');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to verify email';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, getUserProfile]);

  // Resend verification email
  const resendVerification = useCallback(async (email: string): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      const response = await traditionalAuthAPI.resendVerification(email);

      if (response.success) {
        toast.success('Verification email sent! Check your inbox.');
      } else {
        throw new Error('Failed to send verification email');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to send verification email';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  return {
    // State
    ...authState,
    
    // Actions
    login,
    register,
    logout,
    forgotPassword,
    resetPassword,
    changePassword,
    getUserProfile,
    updateProfile,
    checkAuthStatus,
    verifyEmail,
    resendVerification,
    
    // Utilities
    clearError,
  };
};