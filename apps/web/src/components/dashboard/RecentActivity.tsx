'use client';

import Link from 'next/link';
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/20/solid';

const activities = [
  {
    id: '1',
    type: 'deployment',
    title: 'Smart Contract Deployment',
    description: 'Deployed TokenContract to Goerli testnet',
    timestamp: '2 minutes ago',
    status: 'success' as const,
  },
  {
    id: '2',
    type: 'security',
    title: 'Security Scan Completed',
    description: 'SAST scan found 2 medium severity issues',
    timestamp: '15 minutes ago',
    status: 'warning' as const,
  },
  {
    id: '3',
    type: 'pipeline',
    title: 'CI/CD Pipeline Started',
    description: 'Building and testing feature/web3-auth branch',
    timestamp: '32 minutes ago',
    status: 'running' as const,
  },
  {
    id: '4',
    type: 'network',
    title: 'Network Sync Completed',
    description: 'Sepolia testnet fully synchronized',
    timestamp: '1 hour ago',
    status: 'success' as const,
  },
  {
    id: '5',
    type: 'alert',
    title: 'High CPU Usage Alert',
    description: 'Node ethereum-mainnet-1 CPU usage above 85%',
    timestamp: '2 hours ago',
    status: 'error' as const,
  },
];

const getActivityIcon = (type: string) => {
  switch (type) {
    case 'deployment':
      return '🚀';
    case 'security':
      return '🔒';
    case 'pipeline':
      return '⚙️';
    case 'network':
      return '🌐';
    case 'alert':
      return '⚠️';
    default:
      return '📝';
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'success':
      return 'text-success-600';
    case 'warning':
      return 'text-warning-600';
    case 'error':
      return 'text-danger-600';
    case 'running':
      return 'text-primary-600';
    default:
      return 'text-gray-600';
  }
};

export function RecentActivity() {
  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
          <Link
            href="/activity"
            className="text-sm text-primary-600 hover:text-primary-500 flex items-center"
          >
            View all
            <ArrowTopRightOnSquareIcon className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </div>
      <div className="p-6">
        <div className="flow-root">
          <ul className="-mb-8">
            {activities.map((activity, activityIdx) => (
              <li key={activity.id}>
                <div className="relative pb-8">
                  {activityIdx !== activities.length - 1 ? (
                    <span
                      className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                      aria-hidden="true"
                    />
                  ) : null}
                  <div className="relative flex space-x-3">
                    <div>
                      <span className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center text-sm">
                        {getActivityIcon(activity.type)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {activity.title}
                        </p>
                        <p className="text-sm text-gray-500">
                          {activity.description}
                        </p>
                      </div>
                      <div className="text-right text-sm whitespace-nowrap">
                        <time className="text-gray-500">{activity.timestamp}</time>
                        <div className={`text-xs font-medium ${getStatusColor(activity.status)}`}>
                          {activity.status}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}