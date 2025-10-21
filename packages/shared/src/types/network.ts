import { z } from 'zod';

// Network Status Enum
export const NetworkStatusSchema = z.enum([
  'active',
  'inactive',
  'syncing',
  'error',
  'maintenance'
]);

export type NetworkStatus = z.infer<typeof NetworkStatusSchema>;

// Network Type Enum
export const NetworkTypeSchema = z.enum([
  'mainnet',
  'testnet',
  'devnet',
  'private'
]);

export type NetworkType = z.infer<typeof NetworkTypeSchema>;

// Consensus Type Enum
export const ConsensusTypeSchema = z.enum([
  'pow',
  'pos',
  'poa'
]);

export type ConsensusType = z.infer<typeof ConsensusTypeSchema>;

// Network Metrics Schema
export const NetworkMetricsSchema = z.object({
  blockHeight: z.number().int().positive(),
  blockTime: z.number().positive(),
  gasPrice: z.string(),
  gasLimit: z.string(),
  difficulty: z.string().optional(),
  hashRate: z.string().optional(),
  validatorCount: z.number().int().nonnegative().optional(),
  activeValidators: z.number().int().nonnegative().optional(),
  peerCount: z.number().int().nonnegative(),
  syncProgress: z.number().min(0).max(100),
  lastUpdated: z.date()
});

export type NetworkMetrics = z.infer<typeof NetworkMetricsSchema>;

// Ethereum Node Schema
export const EthereumNodeSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  client: z.enum(['geth', 'besu', 'nethermind', 'erigon']),
  version: z.string(),
  endpoint: z.string().url(),
  status: z.enum(['running', 'stopped', 'error', 'syncing']),
  region: z.string(),
  resources: z.object({
    cpu: z.string(),
    memory: z.string(),
    storage: z.string()
  }),
  metrics: z.object({
    uptime: z.number().nonnegative(),
    cpuUsage: z.number().min(0).max(100),
    memoryUsage: z.number().min(0).max(100),
    diskUsage: z.number().min(0).max(100),
    networkIn: z.string(),
    networkOut: z.string()
  }),
  createdAt: z.date(),
  updatedAt: z.date()
});

export type EthereumNode = z.infer<typeof EthereumNodeSchema>;

// Main Ethereum Network Schema
export const EthereumNetworkSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  chainId: z.number().int().positive(),
  networkType: NetworkTypeSchema,
  consensus: ConsensusTypeSchema,
  rpcEndpoint: z.string().url(),
  wsEndpoint: z.string().url().optional(),
  explorerUrl: z.string().url().optional(),
  nodes: z.array(EthereumNodeSchema),
  status: NetworkStatusSchema,
  metrics: NetworkMetricsSchema,
  configuration: z.object({
    blockTime: z.number().positive(),
    gasLimit: z.string(),
    chainConfig: z.record(z.any()).optional()
  }),
  createdAt: z.date(),
  updatedAt: z.date()
});

export type EthereumNetwork = z.infer<typeof EthereumNetworkSchema>;