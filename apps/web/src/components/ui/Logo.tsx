'use client';

import Link from 'next/link';

export function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center space-x-2">
      <div className="flex items-center justify-center w-8 h-8 bg-gradient-to-br from-primary-500 to-ethereum-500 rounded-lg">
        <svg
          className="w-5 h-5 text-white"
          fill="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-gray-900">Ethereum</span>
        <span className="text-xs text-gray-500">DevOps Toolkit</span>
      </div>
    </Link>
  );
}