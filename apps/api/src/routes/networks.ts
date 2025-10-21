import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { NetworkModel, CreateNetworkInput, UpdateNetworkInput } from '../models/network';
import { NodeModel, CreateNodeInput, UpdateNodeInput } from '../models/node';
import { authorize } from '../middleware/auth';
import { catchAsync } from '../middleware/errorHandler';
import { notifyNetworkUpdate } from '../services/websocketService';

const router = Router();

// Validation schemas
const CreateNetworkSchema = z.object({
  name: z.string().min(1).max(100),
  chainId: z.number().int().positive().max(999999),
  networkType: z.enum(['MAINNET', 'TESTNET', 'DEVNET', 'PRIVATE']),
  consensus: z.enum(['POW', 'POS', 'POA']),
  rpcEndpoint: z.string().url(),
  wsEndpoint: z.string().url().optional(),
  explorerUrl: z.string().url().optional(),
  blockTime: z.number().positive(),
  gasLimit: z.string().regex(/^\d+$/),
  chainConfig: z.record(z.any()).optional()
});

const UpdateNetworkSchema = CreateNetworkSchema.partial();

const CreateNodeSchema = z.object({
  name: z.string().min(1).max(100),
  client: z.enum(['GETH', 'BESU', 'NETHERMIND', 'ERIGON']),
  version: z.string().min(1),
  endpoint: z.string().url(),
  region: z.string().min(1),
  cpu: z.string().min(1),
  memory: z.string().min(1),
  storage: z.string().min(1)
});

const UpdateNodeSchema = CreateNodeSchema.partial();

const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
  networkType: z.enum(['MAINNET', 'TESTNET', 'DEVNET', 'PRIVATE']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SYNCING', 'ERROR', 'MAINTENANCE']).optional()
});

/**
 * GET /api/v1/networks
 * List all Ethereum networks with pagination and filtering
 */
router.get('/', catchAsync(async (req: Request, res: Response) => {
  const query = PaginationSchema.parse(req.query);
  
  const result = await NetworkModel.list({
    page: query.page,
    limit: query.limit,
    networkType: query.networkType,
    status: query.status,
    search: query.search
  });

  res.json({
    success: true,
    data: result.networks,
    meta: {
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    }
  });
}));

/**
 * POST /api/v1/networks
 * Create a new Ethereum network
 */
router.post('/', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const networkData = CreateNetworkSchema.parse(req.body);
  
  const network = await NetworkModel.create(networkData);

  // Notify WebSocket clients
  notifyNetworkUpdate(network.id, {
    action: 'created',
    network: {
      id: network.id,
      name: network.name,
      chainId: network.chainId,
      status: network.status
    }
  });

  res.status(201).json({
    success: true,
    data: { network },
    message: 'Network created successfully'
  });
}));

/**
 * GET /api/v1/networks/:id
 * Get a specific Ethereum network by ID
 */
router.get('/:id', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const network = await NetworkModel.findById(id);

  res.json({
    success: true,
    data: { network }
  });
}));

/**
 * PUT /api/v1/networks/:id
 * Update an Ethereum network
 */
router.put('/:id', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updateData = UpdateNetworkSchema.parse(req.body);
  
  const network = await NetworkModel.update(id, updateData);

  // Notify WebSocket clients
  notifyNetworkUpdate(network.id, {
    action: 'updated',
    network: {
      id: network.id,
      name: network.name,
      chainId: network.chainId,
      status: network.status
    }
  });

  res.json({
    success: true,
    data: { network },
    message: 'Network updated successfully'
  });
}));

/**
 * DELETE /api/v1/networks/:id
 * Delete an Ethereum network
 */
router.delete('/:id', authorize(['ADMIN']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  // Get network info before deletion for notification
  const network = await NetworkModel.findById(id);
  
  await NetworkModel.delete(id);

  // Notify WebSocket clients
  notifyNetworkUpdate(id, {
    action: 'deleted',
    network: {
      id: network.id,
      name: network.name,
      chainId: network.chainId
    }
  });

  res.json({
    success: true,
    message: 'Network deleted successfully'
  });
}));

/**
 * POST /api/v1/networks/:id/start-monitoring
 * Start monitoring an Ethereum network
 */
router.post('/:id/start-monitoring', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  // This would typically start background monitoring processes
  await NetworkModel.updateStatus(id, 'ACTIVE');

  // Notify WebSocket clients
  notifyNetworkUpdate(id, {
    action: 'monitoring_started',
    status: 'ACTIVE'
  });

  res.json({
    success: true,
    message: 'Network monitoring started successfully'
  });
}));

/**
 * POST /api/v1/networks/:id/stop-monitoring
 * Stop monitoring an Ethereum network
 */
router.post('/:id/stop-monitoring', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  await NetworkModel.updateStatus(id, 'INACTIVE');

  // Notify WebSocket clients
  notifyNetworkUpdate(id, {
    action: 'monitoring_stopped',
    status: 'INACTIVE'
  });

  res.json({
    success: true,
    message: 'Network monitoring stopped successfully'
  });
}));

/**
 * GET /api/v1/networks/:id/metrics
 * Get real-time metrics for an Ethereum network
 */
router.get('/:id/metrics', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const network = await NetworkModel.findById(id);

  // Return current metrics
  const metrics = {
    blockHeight: network.blockHeight,
    blockTime: network.currentBlockTime,
    gasPrice: network.gasPrice,
    difficulty: network.difficulty,
    hashRate: network.hashRate,
    validatorCount: network.validatorCount,
    activeValidators: network.activeValidators,
    peerCount: network.peerCount,
    syncProgress: network.syncProgress,
    lastUpdated: network.lastUpdated
  };

  res.json({
    success: true,
    data: { metrics }
  });
}));

/**
 * GET /api/v1/networks/:id/nodes
 * Get all nodes for a specific network
 */
router.get('/:id/nodes', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const query = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    status: z.enum(['RUNNING', 'STOPPED', 'ERROR', 'SYNCING']).optional(),
    client: z.enum(['GETH', 'BESU', 'NETHERMIND', 'ERIGON']).optional(),
    region: z.string().optional()
  }).parse(req.query);

  const result = await NodeModel.list({
    networkId: id,
    status: query.status,
    client: query.client,
    region: query.region,
    page: query.page,
    limit: query.limit
  });

  res.json({
    success: true,
    data: result.nodes,
    meta: {
      pagination: result.pagination,
      timestamp: new Date().toISOString()
    }
  });
}));

/**
 * POST /api/v1/networks/:id/nodes
 * Create a new node for a network
 */
router.post('/:id/nodes', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id: networkId } = req.params;
  const nodeData = CreateNodeSchema.parse(req.body);
  
  const node = await NodeModel.create({
    ...nodeData,
    networkId
  });

  // Notify WebSocket clients
  notifyNetworkUpdate(networkId, {
    action: 'node_created',
    node: {
      id: node.id,
      name: node.name,
      client: node.client,
      status: node.status
    }
  });

  res.status(201).json({
    success: true,
    data: { node },
    message: 'Node created successfully'
  });
}));

/**
 * GET /api/v1/networks/:networkId/nodes/:nodeId
 * Get a specific node
 */
router.get('/:networkId/nodes/:nodeId', catchAsync(async (req: Request, res: Response) => {
  const { nodeId } = req.params;
  
  const node = await NodeModel.findById(nodeId);

  res.json({
    success: true,
    data: { node }
  });
}));

/**
 * PUT /api/v1/networks/:networkId/nodes/:nodeId
 * Update a node
 */
router.put('/:networkId/nodes/:nodeId', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { networkId, nodeId } = req.params;
  const updateData = UpdateNodeSchema.parse(req.body);
  
  const node = await NodeModel.update(nodeId, updateData);

  // Notify WebSocket clients
  notifyNetworkUpdate(networkId, {
    action: 'node_updated',
    node: {
      id: node.id,
      name: node.name,
      client: node.client,
      status: node.status
    }
  });

  res.json({
    success: true,
    data: { node },
    message: 'Node updated successfully'
  });
}));

/**
 * DELETE /api/v1/networks/:networkId/nodes/:nodeId
 * Delete a node
 */
router.delete('/:networkId/nodes/:nodeId', authorize(['ADMIN']), catchAsync(async (req: Request, res: Response) => {
  const { networkId, nodeId } = req.params;
  
  // Get node info before deletion
  const node = await NodeModel.findById(nodeId);
  
  await NodeModel.delete(nodeId);

  // Notify WebSocket clients
  notifyNetworkUpdate(networkId, {
    action: 'node_deleted',
    node: {
      id: node.id,
      name: node.name,
      client: node.client
    }
  });

  res.json({
    success: true,
    message: 'Node deleted successfully'
  });
}));

/**
 * POST /api/v1/networks/:networkId/nodes/:nodeId/start
 * Start a node
 */
router.post('/:networkId/nodes/:nodeId/start', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { networkId, nodeId } = req.params;
  
  await NodeModel.updateStatus(nodeId, 'RUNNING');

  // Notify WebSocket clients
  notifyNetworkUpdate(networkId, {
    action: 'node_started',
    nodeId,
    status: 'RUNNING'
  });

  res.json({
    success: true,
    message: 'Node started successfully'
  });
}));

/**
 * POST /api/v1/networks/:networkId/nodes/:nodeId/stop
 * Stop a node
 */
router.post('/:networkId/nodes/:nodeId/stop', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { networkId, nodeId } = req.params;
  
  await NodeModel.updateStatus(nodeId, 'STOPPED');

  // Notify WebSocket clients
  notifyNetworkUpdate(networkId, {
    action: 'node_stopped',
    nodeId,
    status: 'STOPPED'
  });

  res.json({
    success: true,
    message: 'Node stopped successfully'
  });
}));

/**
 * GET /api/v1/networks/:networkId/nodes/:nodeId/health
 * Get node health status
 */
router.get('/:networkId/nodes/:nodeId/health', catchAsync(async (req: Request, res: Response) => {
  const { nodeId } = req.params;
  
  const healthStatus = await NodeModel.getHealthStatus(nodeId);

  res.json({
    success: true,
    data: { health: healthStatus }
  });
}));

/**
 * GET /api/v1/networks/stats
 * Get network statistics
 */
router.get('/stats', catchAsync(async (req: Request, res: Response) => {
  const stats = await NetworkModel.getStats();

  res.json({
    success: true,
    data: { stats }
  });
}));

/**
 * GET /api/v1/networks/:id/nodes/stats
 * Get node statistics for a network
 */
router.get('/:id/nodes/stats', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const stats = await NodeModel.getStats(id);

  res.json({
    success: true,
    data: { stats }
  });
}));

export default router;