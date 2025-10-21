import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pipelines - Ethereum DevOps Toolkit',
  description: 'Manage your CI/CD pipelines and deployments',
};

export default function PipelinesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Pipelines</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your CI/CD pipelines and deployment workflows
        </p>
      </div>
      
      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
        <p className="text-gray-500">Pipeline management interface coming soon...</p>
      </div>
    </div>
  );
}