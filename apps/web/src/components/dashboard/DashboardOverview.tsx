'use client';

import { StatsGrid } from './StatsGrid';
import { NetworkStatusCard } from './NetworkStatusCard';
import { RecentActivity } from './RecentActivity';
import { QuickActions } from './QuickActions';

export function DashboardOverview() {
  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <StatsGrid />
      
      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - 2/3 width */}
        <div className="lg:col-span-2 space-y-6">
          <NetworkStatusCard />
          <RecentActivity />
        </div>
        
        {/* Right Column - 1/3 width */}
        <div className="space-y-6">
          <QuickActions />
        </div>
      </div>
    </div>
  );
}