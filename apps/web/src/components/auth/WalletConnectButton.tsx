import React, { useState } from 'react';
import { useConnect, useAccount } from 'wagmi';
import { toast } from 'react-hot-toast';
import { 
  WalletIcon, 
  ChevronDownIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon 
} from '@heroicons/react/24/outline';
import { useWeb3Auth } from '../../hooks/useWeb3Auth';

interface WalletOption {
  id: string;
  name: string;
  icon: string;
  description: string;
}

const walletOptions: WalletOption[] = [
  {
    id: 'metaMask',
    name: 'MetaMask',
    icon: '/icons/metamask.svg',
    description: 'Connect using MetaMask wallet',
  },
  {
    id: 'walletConnect',
    name: 'WalletConnect',
    icon: '/icons/walletconnect.svg',
    description: 'Connect using WalletConnect protocol',
  },
  {
    id: 'coinbaseWallet',
    name: 'Coinbase Wallet',
    icon: '/icons/coinbase.svg',
    description: 'Connect using Coinbase Wallet',
  },
  {
    id: 'injected',
    name: 'Browser Wallet',
    icon: '/icons/wallet.svg',
    description: 'Connect using injected wallet',
  },
];

export const WalletConnectButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isConnecting, setIsConnecting] = useState<string | null>(null);
  
  const { connectors, connect, isPending } = useConnect();
  const { isConnected } = useAccount();
  const { 
    isAuthenticated, 
    authenticate, 
    isLoading: isAuthenticating,
    isSupportedNetwork,
    chainName,
    formattedAddress 
  } = useWeb3Auth();

  const handleConnect = async (connectorId: string) => {
    const connector = connectors.find(c => c.id === connectorId);
    if (!connector) {
      toast.error('Connector not found');
      return;
    }

    setIsConnecting(connectorId);
    
    try {
      await connect({ connector });
      setIsOpen(false);
      toast.success(`Connected to ${connector.name}`);
    } catch (error: any) {
      console.error('Connection error:', error);
      toast.error(error.message || 'Failed to connect wallet');
    } finally {
      setIsConnecting(null);
    }
  };

  const handleAuthenticate = async () => {
    try {
      await authenticate();
    } catch (error) {
      // Error is already handled in the hook
    }
  };

  // If not connected, show wallet selection
  if (!isConnected) {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          disabled={isPending}
        >
          <WalletIcon className="w-5 h-5 mr-2" />
          Connect Wallet
          <ChevronDownIcon className="w-4 h-4 ml-2" />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
            <div className="p-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Connect Wallet</h3>
              <p className="text-sm text-gray-500 mt-1">
                Choose your preferred wallet to connect to Ethereum DevOps Toolkit
              </p>
            </div>
            
            <div className="p-2">
              {walletOptions.map((wallet) => {
                const connector = connectors.find(c => c.id === wallet.id);
                const isLoading = isConnecting === wallet.id;
                
                return (
                  <button
                    key={wallet.id}
                    onClick={() => handleConnect(wallet.id)}
                    disabled={!connector || isLoading || isPending}
                    className="w-full flex items-center p-3 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <div className="w-8 h-8 mr-3 flex-shrink-0">
                      <img 
                        src={wallet.icon} 
                        alt={wallet.name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/icons/wallet.svg';
                        }}
                      />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="text-sm font-medium text-gray-900">
                        {wallet.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {wallet.description}
                      </div>
                    </div>
                    {isLoading && (
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                    )}
                  </button>
                );
              })}
            </div>
            
            <div className="p-4 border-t border-gray-200 bg-gray-50 rounded-b-lg">
              <p className="text-xs text-gray-500">
                By connecting a wallet, you agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // If connected but not authenticated, show authenticate button
  if (isConnected && !isAuthenticated) {
    return (
      <div className="flex flex-col items-end space-y-2">
        {!isSupportedNetwork && (
          <div className="flex items-center text-amber-600 text-sm">
            <ExclamationTriangleIcon className="w-4 h-4 mr-1" />
            Unsupported network: {chainName}
          </div>
        )}
        
        <button
          onClick={handleAuthenticate}
          disabled={isAuthenticating || !isSupportedNetwork}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isAuthenticating ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
              Authenticating...
            </>
          ) : (
            <>
              <CheckCircleIcon className="w-5 h-5 mr-2" />
              Sign Message
            </>
          )}
        </button>
        
        <div className="text-xs text-gray-500">
          Connected: {formattedAddress} on {chainName}
        </div>
      </div>
    );
  }

  // If authenticated, show success state
  return (
    <div className="flex items-center space-x-2 text-sm">
      <div className="flex items-center text-green-600">
        <CheckCircleIcon className="w-5 h-5 mr-1" />
        <span className="font-medium">Authenticated</span>
      </div>
      <div className="text-gray-500">
        {formattedAddress} on {chainName}
      </div>
    </div>
  );
};