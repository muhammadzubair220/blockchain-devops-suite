'use client';

import Link from 'next/link';
import { 
  PlusIcon, 
  PlayIcon, 
  ShieldCheckIcon, 
  CogIcon,
  DocumentPlusIcon,
  RocketLaunchIcon
} from '@heroicons/react/24/outline';

const actions = [
  {
    name: 'Deploy Network',
    description: 'Launch a new Ethereum network',
    href: '/networks/new',
    icon: PlusIcon,
    color: 'bg-primary-500 hover:bg-primary-600',
  },
  {
    name: 'Run Pipeline',
    description: 'Execute a deployment pipeline',
    href: '/pipelines/run',
    icon: PlayIcon,
    color: 'bg-success-500 hover:bg-success-600',
  },
  {
    name: 'Security Scan',
    description: 'Start a security audit',
    href: '/security/scan',
    icon: ShieldCheckIcon,
    color: 'bg-warning-500 hover:bg-warning-600',
  },
  {
    name: 'Deploy Contract',
    description: 'Deploy smart contract',
    href: '/contracts/deploy',
    icon: RocketLaunchIcon,
    color: 'bg-ethereum-500 hover:bg-ethereum-600',
  },
  {
    name: 'Create Report',
    description: 'Generate analytics report',
    href: '/reports/new',
    icon: DocumentPlusIcon,
    color: 'bg-purple-500 hover:bg-purple-600',
  },
  {
    name: 'System Settings',
    description: 'Configure platform settings',
    href: '/settings',
    icon: CogIcon,
    color: 'bg-gray-500 hover:bg-gray-600',
  },
];

export function QuickActions() {
  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 gap-4">
          {actions.map((action) => (
            <Link
              key={action.name}
              href={action.href}
              className="group relative rounded-lg p-4 border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200"
            >
              <div className="flex items-start space-x-3">
                <div className={`flex-shrink-0 p-2 rounded-lg text-white ${action.color}`}>
                  <action.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-medium text-gray-900 group-hover:text-primary-600">
                    {action.name}
                  </h4>
                  <p className="text-sm text-gray-500 mt-1">
                    {action.description}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}