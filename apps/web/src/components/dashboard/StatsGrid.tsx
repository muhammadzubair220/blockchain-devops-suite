'use client';

import { 
  GlobeAltIcon, 
  CommandLineIcon, 
  ShieldCheckIcon, 
  ChartBarIcon 
} from '@heroicons/react/24/outline';

const stats = [
  {
    name: 'Active Networks',
    value: '12',
    change: '+2',
    changeType: 'positive' as const,
    icon: GlobeAltIcon,
  },
  {
    name: 'Running Pipelines',
    value: '8',
    change: '+1',
    changeType: 'positive' as const,
    icon: CommandLineIcon,
  },
  {
    name: 'Security Scans',
    value: '24',
    change: '+6',
    changeType: 'positive' as const,
    icon: ShieldCheckIcon,
  },
  {
    name: 'Success Rate',
    value: '98.5%',
    change: '+0.3%',
    changeType: 'positive' as const,
    icon: ChartBarIcon,
  },
];

export function StatsGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div
          key={stat.name}
          className="bg-white overflow-hidden shadow-sm rounded-lg border border-gray-200"
        >
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <stat.icon className="h-6 w-6 text-gray-400" aria-hidden="true" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    {stat.name}
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {stat.value}
                    </div>
                    <div
                      className={`ml-2 flex items-baseline text-sm font-semibold ${
                        stat.changeType === 'positive'
                          ? 'text-success-600'
                          : 'text-danger-600'
                      }`}
                    >
                      {stat.change}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}