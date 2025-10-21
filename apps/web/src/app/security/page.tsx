import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Security - Ethereum DevOps Toolkit',
  description: 'Security scanning and compliance monitoring',
};

export default function SecurityPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Security</h1>
        <p className="mt-1 text-sm text-gray-500">
          Monitor security scans, vulnerabilities, and compliance status
        </p>
      </div>
      
      <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-red-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-red-800">High Risk</h3>
            <p className="text-2xl font-bold text-red-600">2</p>
            <p className="text-sm text-red-600">Critical vulnerabilities</p>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-yellow-800">Medium Risk</h3>
            <p className="text-2xl font-bold text-yellow-600">5</p>
            <p className="text-sm text-yellow-600">Moderate issues</p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-green-800">Compliance</h3>
            <p className="text-2xl font-bold text-green-600">85%</p>
            <p className="text-sm text-green-600">Security score</p>
          </div>
        </div>
        
        <div className="space-y-4">
          <h4 className="text-lg font-medium text-gray-900">Recent Security Alerts</h4>
          <div className="space-y-3">
            <div className="flex items-center p-3 bg-red-50 rounded-lg">
              <div className="w-2 h-2 bg-red-500 rounded-full mr-3"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Reentrancy vulnerability detected</p>
                <p className="text-xs text-gray-500">TokenContract.sol:45 - 30 minutes ago</p>
              </div>
              <button className="text-red-600 hover:text-red-800 text-sm">Fix</button>
            </div>
            <div className="flex items-center p-3 bg-yellow-50 rounded-lg">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Unusual transaction pattern</p>
                <p className="text-xs text-gray-500">Network monitoring - 2 hours ago</p>
              </div>
              <button className="text-yellow-600 hover:text-yellow-800 text-sm">Review</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}