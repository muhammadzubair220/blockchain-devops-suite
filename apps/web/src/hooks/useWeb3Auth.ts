import { useState, useEffect, useCallback } from 'react';
import { useAccount, useSignMessage, useDisconnect, useChainId } from 'wagmi';
import { toast } from 'react-hot-toast';
import {
  Web3AuthState,
  initialAuthState,
  getSignMessage,
  generateNonce,
  saveAuthData,
  loadAuthData,
  clearAuthData,
  formatAddress,
  getChainName,
  isSupportedChain,
} from '../lib/auth/web3';

// API endpoints
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface AuthResponse {
  success: boolean;
  token?: string;
  user?: {
    id: string;
    address: string;
    name: string;
    role: string;
  };
  error?: string;
}

export const useWeb3Auth = () => {
  const [authState, setAuthState] = useState<Web3AuthState>(initialAuthState);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Wagmi hooks
  const { address, isConnected, connector } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();

  // Load authentication state from localStorage on mount
  useEffect(() => {
    const savedAuth = loadAuthData();
    if (savedAuth.token && savedAuth.address) {
      setAuthState(prev => ({
        ...prev,
        ...savedAuth,
        isAuthenticated: true,
      }));
    }
  }, []);

  // Update connection state when wallet connection changes
  useEffect(() => {
    setAuthState(prev => ({
      ...prev,
      isConnected,
      address: address || null,
      chainId: chainId || null,
      connector: connector?.name || null,
    }));
  }, [isConnected, address, chainId, connector]);

  // Request nonce from server
  const requestNonce = useCallback(async (walletAddress: string): Promise<string> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/nonce`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ address: walletAddress }),
      });

      if (!response.ok) {
        throw new Error('Failed to get nonce from server');
      }

      const data = await response.json();
      return data.nonce;
    } catch (error) {
      console.error('Error requesting nonce:', error);
      // Fallback to client-side nonce generation
      return generateNonce();
    }
  }, []);

  // Verify signature with server
  const verifyWithServer = useCallback(async (
    walletAddress: string,
    signature: string,
    message: string
  ): Promise<AuthResponse> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: walletAddress,
          signature,
          message,
        }),
      });

      if (!response.ok) {
        throw new Error('Authentication failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Error verifying signature:', error);
      throw error;
    }
  }, []);

  // Authenticate with Web3 wallet
  const authenticate = useCallback(async (): Promise<void> => {
    if (!address || !isConnected) {
      throw new Error('Wallet not connected');
    }

    if (!isSupportedChain(chainId)) {
      throw new Error(`Unsupported network. Please switch to a supported network.`);
    }

    setIsLoading(true);
    setError(null);

    try {
      // Step 1: Request nonce from server
      const nonce = await requestNonce(address);

      // Step 2: Create message to sign
      const message = getSignMessage(address, nonce);

      // Step 3: Request signature from user
      const signature = await signMessageAsync({ message });

      // Step 4: Verify signature with server
      const authResponse = await verifyWithServer(address, signature, message);

      if (authResponse.success && authResponse.token) {
        // Save authentication data
        saveAuthData(authResponse.token, address, chainId);

        // Update state
        setAuthState(prev => ({
          ...prev,
          isAuthenticated: true,
          token: authResponse.token!,
        }));

        toast.success(`Welcome! Connected as ${formatAddress(address)}`);
      } else {
        throw new Error(authResponse.error || 'Authentication failed');
      }
    } catch (error: any) {
      const errorMessage = error.message || 'Authentication failed';
      setError(errorMessage);
      toast.error(errorMessage);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [address, isConnected, chainId, signMessageAsync, requestNonce, verifyWithServer]);

  // Sign out
  const signOut = useCallback(async (): Promise<void> => {
    try {
      // Clear authentication data
      clearAuthData();

      // Reset state
      setAuthState(initialAuthState);

      // Disconnect wallet
      disconnect();

      toast.success('Signed out successfully');
    } catch (error) {
      console.error('Error signing out:', error);
      toast.error('Error signing out');
    }
  }, [disconnect]);

  // Check authentication status
  const checkAuthStatus = useCallback(async (): Promise<boolean> => {
    if (!authState.token) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${authState.token}`,
        },
      });

      if (!response.ok) {
        // Token is invalid, clear auth data
        clearAuthData();
        setAuthState(initialAuthState);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking auth status:', error);
      return false;
    }
  }, [authState.token]);

  // Get user profile
  const getUserProfile = useCallback(async () => {
    if (!authState.token) return null;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${authState.token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to get user profile');
      }

      const data = await response.json();
      return data.user;
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  }, [authState.token]);

  // Switch network
  const switchNetwork = useCallback(async (targetChainId: number): Promise<void> => {
    if (!window.ethereum) {
      throw new Error('No wallet detected');
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }],
      });
    } catch (error: any) {
      if (error.code === 4902) {
        throw new Error('Network not added to wallet');
      }
      throw error;
    }
  }, []);

  return {
    // State
    ...authState,
    isLoading,
    error,
    
    // Computed values
    formattedAddress: address ? formatAddress(address) : null,
    chainName: chainId ? getChainName(chainId) : null,
    isSupportedNetwork: chainId ? isSupportedChain(chainId) : false,
    
    // Actions
    authenticate,
    signOut,
    checkAuthStatus,
    getUserProfile,
    switchNetwork,
    
    // Utilities
    clearError: () => setError(null),
  };
};