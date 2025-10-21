'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import {
  HomeIcon,
  GlobeAltIcon,
  CogIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  CommandLineIcon,
  CubeIcon,
  BoltIcon,
  DocumentChartBarIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Networks', href: '/networks', icon: GlobeAltIcon },
  { name: 'Pipelines', href: '/pipelines', icon: CommandLineIcon },
  { name: 'Security', href: '/security', icon: ShieldCheckIcon },
  { name: 'Infrastructure', href: '/infrastructure', icon: CubeIcon },
  { name: 'Analytics', href: '/analytics', icon: ChartBarIcon },
  { name: 'AI Insights', href: '/ai-insights', icon: BoltIcon },
  { name: 'Reports', href: '/reports', icon: DocumentChartBarIcon },
  { name: 'Team', href: '/team', icon: UsersIcon },
  { name: 'Settings', href: '/settings', icon: CogIcon },
];

interface NavigationProps {
  onItemClick?: () => void;
}

export function Navigation({ onItemClick }: NavigationProps) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 px-4 py-6 space-y-1">
      {navigation.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        
        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={onItemClick}
            className={clsx(
              'group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200',
              isActive
                ? 'bg-primary-100 text-primary-700 border-r-2 border-primary-500'
                : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
            )}
          >
            <item.icon
              className={clsx(
                'mr-3 h-5 w-5 flex-shrink-0',
                isActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'
              )}
              aria-hidden="true"
            />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}