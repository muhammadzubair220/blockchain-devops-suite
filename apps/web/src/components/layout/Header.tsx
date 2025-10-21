'use client';

import { Bars3Icon, BellIcon } from '@heroicons/react/24/outline';
import { UserMenu } from './UserMenu';
import { NotificationMenu } from './NotificationMenu';
import { SearchBar } from '../ui/SearchBar';

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  return (
    <div className="relative z-10 flex-shrink-0 flex h-16 bg-white border-b border-gray-200 shadow-sm">
      {/* Mobile menu button */}
      <button
        type="button"
        className="px-4 border-r border-gray-200 text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500 lg:hidden"
        onClick={onMenuClick}
      >
        <span className="sr-only">Open sidebar</span>
        <Bars3Icon className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Header content */}
      <div className="flex-1 px-4 flex justify-between items-center">
        {/* Search */}
        <div className="flex-1 max-w-lg">
          <SearchBar />
        </div>

        {/* Right side */}
        <div className="ml-4 flex items-center space-x-4">
          {/* Notifications */}
          <NotificationMenu />

          {/* User menu */}
          <UserMenu />
        </div>
      </div>
    </div>
  );
}