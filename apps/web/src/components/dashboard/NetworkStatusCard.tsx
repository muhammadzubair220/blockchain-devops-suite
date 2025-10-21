'use client';

import Link from 'next/link';
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid';

const networks = [
  {
    id: '1',
    name: 'Ethereum Mainnet',
    status: 'healthy' as const,
    blockHeight: '18,500,234',
    peers: 45,
    syncProgress: 100,
  },
  {
    id: '2',
    name: 'Goerli Testnet',
    status: 'healthy' as const,
    blockHeight: '9,876,543',
    peers: 23,
    syncProgress: 100,
  },
  {
    id: '3',
    name: 'Sepolia Testnet',
    status: 'syncing' as const,
    blockHeight: '4,567,890',
    peers: 18,
    syncProgress: 87,
  },
  {
    id: '4',
    name: 'Custom Devnet',
    status: 'error' as const,
    blockHeight: '12,345',
    peers: 0,
    syncProgress: 0,
  },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'healthy':
      return 'text-success-600 bg-success-100';
    case 'syncing':
      return 'text-warning-600 bg-warning-100';
    case 'error':
      return 'text-danger-600 bg-danger-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
};

const getStatusText = (status: string) => {
  switch (status) {
    case 'healthy':
      return 'Healthy';
    case 'syncing':
      return 'Syncing';
    case 'error':
      return 'Error';
    default:
      return 'Unknown';
  }
};

export function NetworkStatusCard() {
  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Network Status</h3>
          <Link
            href="/networks"
            className="text-sm text-primary-600 hover:text-primary-500 flex items-center"
          >
            View all
            <ArrowTopRightOnSquareIcon className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </div>
      <div className="p-6">
        <div className="space-y-4">
          {networks.map((network) => (
            <div
              key={network.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center space-x-4">
                <div className="flex-shrink-0">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                      network.status
                    )}`}
                  >
                    {getStatusText(network.status)}
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-900">
                    {network.name}
                  </h4>
                  <p className="text-sm text-gray-500">
                    Block #{network.blockHeight} • {network.peers} peers
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {network.status === 'syncing' && (
                  <div className="flex items-center space-x-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-warning-500 h-2 rounded-full"
                        style={{ width: `${network.syncProgress}%` }}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {network.syncProgress}%
                    </span>
                  </div>
                )}
                <Link
                  href={`/networks/${network.id}`}
                  className="text-primary-600 hover:text-primary-500"
                >
                  <ArrowTopRightOnSquareIcon className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}