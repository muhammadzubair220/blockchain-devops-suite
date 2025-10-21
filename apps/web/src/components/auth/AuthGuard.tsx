import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useWeb3Auth } from '../../hooks/useWeb3Auth';
import { WalletConnectButton } from './WalletConnectButton';
import { 
  ShieldCheckIcon, 
  ExclamationTriangleIcon,
  ArrowPathIcon 
} from '@heroicons/react/24/outline';

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
  fallback?: React.ReactNode;
}

export const AuthGuard: React.FC<AuthGuardProps> = ({
  children,
  requireAuth = true,
  redirectTo = '/login',
  fallback,
}) => {
  const [isChecking, setIsChecking] = useState(true);
  const router = useRouter();
  const { 
    isAuthenticated, 
    isConnected, 
    checkAuthStatus, 
    error,
    isSupportedNetwork,
    chainName 
  } = useWeb3Auth();

  useEffect(() => {
    const checkAuth = async () => {
      if (!requireAuth) {
        setIsChecking(false);
        return;
      }

      try {
        if (isAuthenticated) {
          // Verify token is still valid
          const isValid = await checkAuthStatus();
          if (!isValid && redirectTo) {
            router.push(redirectTo);
            return;
          }
        } else if (redirectTo && router.pathname !== redirectTo) {
          router.push(redirectTo);
          return;
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        if (redirectTo) {
          router.push(redirectTo);
          return;
        }
      } finally {
        setIsChecking(false);
      }
    };

    checkAuth();
  }, [isAuthenticated, requireAuth, redirectTo, router, checkAuthStatus]);

  // Show loading state while checking authentication
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <ArrowPathIcon className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // If authentication is not required, render children
  if (!requireAuth) {
    return <>{children}</>;
  }

  // If authenticated and on supported network, render children
  if (isAuthenticated && isSupportedNetwork) {
    return <>{children}</>;
  }

  // Show custom fallback if provided
  if (fallback) {
    return <>{fallback}</>;
  }

  // Default authentication required screen
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <ShieldCheckIcon className="mx-auto h-12 w-12 text-blue-600" />
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Authentication Required
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Please connect your Web3 wallet to access the Ethereum DevOps Toolkit
          </p>
        </div>

        <div className="space-y-6">
          {/* Connection Status */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Connection Status</h3>
            
            <div className="space-y-3">
              {/* Wallet Connection */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Wallet Connected</span>
                <div className="flex items-center">
                  {isConnected ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full mr-1"></div>
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-1"></div>
                      Not Connected
                    </span>
                  )}
                </div>
              </div>

              {/* Network Support */}
              {isConnected && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Network</span>
                  <div className="flex items-center">
                    {isSupportedNetwork ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <div className="w-1.5 h-1.5 bg-green-400 rounded-full mr-1"></div>
                        {chainName}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        <div className="w-1.5 h-1.5 bg-red-400 rounded-full mr-1"></div>
                        {chainName} (Unsupported)
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Authentication */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Authenticated</span>
                <div className="flex items-center">
                  {isAuthenticated ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <div className="w-1.5 h-1.5 bg-green-400 rounded-full mr-1"></div>
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      <div className="w-1.5 h-1.5 bg-gray-400 rounded-full mr-1"></div>
                      Not Verified
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    Authentication Error
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    {error}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Connect Button */}
          <div className="flex justify-center">
            <WalletConnectButton />
          </div>

          {/* Help Text */}
          <div className="text-center">
            <p className="text-xs text-gray-500">
              Don't have a Web3 wallet?{' '}
              <a 
                href="https://metamask.io/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-500"
              >
                Install MetaMask
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};