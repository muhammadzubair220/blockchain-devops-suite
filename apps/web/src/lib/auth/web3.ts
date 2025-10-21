import { createConfig, http } from 'wagmi';
import { mainnet, goerli, sepolia, polygon, arbitrum } from 'wagmi/chains';
import { injected, metaMask, walletConnect, coinbaseWallet } from 'wagmi/connectors';

// Supported chains for the Ethereum DevOps Toolkit
export const supportedChains = [
  mainnet,
  goerli,
  sepolia,
  polygon,
  arbitrum,
] as const;

// WalletConnect project ID (should be set in environment variables)
const walletConnectProjectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '';

// Wagmi configuration
export const wagmiConfig = createConfig({
  chains: supportedChains,
  connectors: [
    injected(),
    metaMask(),
    walletConnect({
      projectId: walletConnectProjectId,
    }),
    coinbaseWallet({
      appName: 'Ethereum DevOps Toolkit',
      appLogoUrl: '/logo.png',
    }),
  ],
  transports: {
    [mainnet.id]: http(),
    [goerli.id]: http(),
    [sepolia.id]: http(),
    [polygon.id]: http(),
    [arbitrum.id]: http(),
  },
});

// Message for signature verification
export const getSignMessage = (address: string, nonce: string) => {
  return `Welcome to Ethereum DevOps Toolkit!

This request will not trigger a blockchain transaction or cost any gas fees.

Your authentication status will reset after 24 hours.

Wallet address: ${address}
Nonce: ${nonce}`;
};

// Verify signature utility
export const verifySignature = async (
  message: string,
  signature: string,
  address: string
): Promise<boolean> => {
  try {
    const { verifyMessage } = await import('viem');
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

// Supported wallet types
export type WalletType = 'metamask' | 'walletconnect' | 'coinbase' | 'injected';

// Authentication state interface
export interface Web3AuthState {
  isConnected: boolean;
  address: string | null;
  chainId: number | null;
  connector: string | null;
  isAuthenticated: boolean;
  token: string | null;
}

// Initial authentication state
export const initialAuthState: Web3AuthState = {
  isConnected: false,
  address: null,
  chainId: null,
  connector: null,
  isAuthenticated: false,
  token: null,
};

// Local storage keys
export const AUTH_STORAGE_KEYS = {
  TOKEN: 'eth_devops_auth_token',
  ADDRESS: 'eth_devops_wallet_address',
  CHAIN_ID: 'eth_devops_chain_id',
  EXPIRES_AT: 'eth_devops_token_expires_at',
} as const;

// Token expiration time (24 hours)
export const TOKEN_EXPIRATION_TIME = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

// Check if token is expired
export const isTokenExpired = (expiresAt: string | null): boolean => {
  if (!expiresAt) return true;
  return Date.now() > parseInt(expiresAt);
};

// Clear authentication data from localStorage
export const clearAuthData = (): void => {
  Object.values(AUTH_STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
};

// Save authentication data to localStorage
export const saveAuthData = (token: string, address: string, chainId: number): void => {
  const expiresAt = (Date.now() + TOKEN_EXPIRATION_TIME).toString();
  
  localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, token);
  localStorage.setItem(AUTH_STORAGE_KEYS.ADDRESS, address);
  localStorage.setItem(AUTH_STORAGE_KEYS.CHAIN_ID, chainId.toString());
  localStorage.setItem(AUTH_STORAGE_KEYS.EXPIRES_AT, expiresAt);
};

// Load authentication data from localStorage
export const loadAuthData = (): Partial<Web3AuthState> => {
  if (typeof window === 'undefined') return {};
  
  const token = localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN);
  const address = localStorage.getItem(AUTH_STORAGE_KEYS.ADDRESS);
  const chainId = localStorage.getItem(AUTH_STORAGE_KEYS.CHAIN_ID);
  const expiresAt = localStorage.getItem(AUTH_STORAGE_KEYS.EXPIRES_AT);
  
  // Check if token is expired
  if (isTokenExpired(expiresAt)) {
    clearAuthData();
    return {};
  }
  
  return {
    token,
    address,
    chainId: chainId ? parseInt(chainId) : null,
    isAuthenticated: !!token && !!address,
  };
};

// Format wallet address for display
export const formatAddress = (address: string, chars = 4): string => {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
};

// Get chain name by ID
export const getChainName = (chainId: number): string => {
  const chain = supportedChains.find(c => c.id === chainId);
  return chain?.name || `Chain ${chainId}`;
};

// Check if chain is supported
export const isSupportedChain = (chainId: number): boolean => {
  return supportedChains.some(chain => chain.id === chainId);
};

// Get explorer URL for address
export const getExplorerUrl = (chainId: number, address: string): string => {
  const chain = supportedChains.find(c => c.id === chainId);
  if (!chain?.blockExplorers?.default) return '';
  
  return `${chain.blockExplorers.default.url}/address/${address}`;
};