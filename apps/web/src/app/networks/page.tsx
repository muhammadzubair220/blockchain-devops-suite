'use client';

import { useState, useEffect } from 'react';
import { Metadata } from 'next';

interface Network {
  id: string;
  name: string;
  status: string;
  blockHeight: string;
  chainId: number;
  rpcUrl: string;
  nodes: number;
  latency: string;
  gasPrice: string;
}

export default function NetworksPage() {
  const [networks, setNetworks] = useState<Network[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNetworks = async () => {
      try {
        const response = await fetch('/api/v1/networks');
        const data = await response.json();
        if (data.success) {
          setNetworks(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch networks:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNetworks();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'bg-green-100 text-green-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      case 'error': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Networks</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your Ethereum networks and monitor node status
          </p>
        </div>
        <div className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Networks</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your Ethereum networks and monitor node status
          </p>
        </div>
        <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
          Add Network
        </button>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {networks.map((network) => (
          <div key={network.id} className="bg-white shadow-sm rounded-lg border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">{network.name}</h3>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(network.status)}`}>
                {network.status}
              </span>
            </div>
            
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Chain ID:</span>
                <span className="text-gray-900">{network.chainId}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Block Height:</span>
                <span className="text-gray-900">{network.blockHeight}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Nodes:</span>
                <span className="text-gray-900">{network.nodes}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Latency:</span>
                <span className="text-gray-900">{network.latency}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Gas Price:</span>
                <span className="text-gray-900">{network.gasPrice}</span>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <button className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded text-sm hover:bg-gray-200">
                  Monitor
                </button>
                <button className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700">
                  Manage
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}