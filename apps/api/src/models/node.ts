import { z } from 'zod';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Node validation schemas
export const CreateNodeSchema = z.object({
  name: z.string().min(1).max(100),
  client: z.enum(['GETH', 'BESU', 'NETHERMIND', 'ERIGON']),
  version: z.string().min(1),
  endpoint: z.string().url(),
  region: z.string().min(1),
  cpu: z.string().min(1),
  memory: z.string().min(1),
  storage: z.string().min(1),
  networkId: z.string().uuid()
});

export const UpdateNodeSchema = CreateNodeSchema.partial().omit({ networkId: true });

export const NodeMetricsSchema = z.object({
  uptime: z.number().nonnegative(),
  cpuUsage: z.number().min(0).max(100),
  memoryUsage: z.number().min(0).max(100),
  diskUsage: z.number().min(0).max(100),
  networkIn: z.string().regex(/^\d+$/),
  networkOut: z.string().regex(/^\d+$/)
});

export class NodeModel {
  /**
   * Create a new Ethereum node
   */
  static async create(data: z.infer<typeof CreateNodeSchema>) {
    const validatedData = CreateNodeSchema.parse(data);
    
    // Verify network exists
    const network = await prisma.ethereumNetwork.findUnique({
      where: { id: validatedData.networkId }
    });
    
    if (!network) {
      throw new Error('Network not found');
    }
    
    const node = await prisma.ethereumNode.create({
      data: {
        ...validatedData,
        status: 'STOPPED',
        uptime: 0,
        cpuUsage: 0,
        memoryUsage: 0,
        diskUsage: 0,
        networkIn: '0',
        networkOut: '0'
      },
      include: {
        network: {
          select: {
            id: true,
            name: true,
            chainId: true,
            networkType: true
          }
        }
      }
    });
    
    return node;
  }

  /**
   * Get node by ID
   */
  static async findById(id: string) {
    const node = await prisma.ethereumNode.findUnique({
      where: { id },
      include: {
        network: {
          select: {
            id: true,
            name: true,
            chainId: true,
            networkType: true,
            status: true
          }
        }
      }
    });
    
    if (!node) {
      throw new Error('Node not found');
    }
    
    return node;
  }

  /**
   * List nodes with filtering
   */
  static async list(options: {
    networkId?: string;
    status?: string;
    client?: string;
    region?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const { networkId, status, client, region, page = 1, limit = 10 } = options;
    const skip = (page - 1) * limit;

    const where: any = {};
    
    if (networkId) {
      where.networkId = networkId;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (client) {
      where.client = client;
    }
    
    if (region) {
      where.region = region;
    }

    const [nodes, total] = await Promise.all([
      prisma.ethereumNode.findMany({
        where,
        include: {
          network: {
            select: {
              id: true,
              name: true,
              chainId: true,
              networkType: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.ethereumNode.count({ where })
    ]);

    return {
      nodes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update node
   */
  static async update(id: string, data: z.infer<typeof UpdateNodeSchema>) {
    const validatedData = UpdateNodeSchema.parse(data);
    
    try {
      const node = await prisma.ethereumNode.update({
        where: { id },
        data: {
          ...validatedData,
          updatedAt: new Date()
        },
        include: {
          network: {
            select: {
              id: true,
              name: true,
              chainId: true,
              networkType: true
            }
          }
        }
      });
      
      return node;
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new Error('Node not found');
      }
      throw error;
    }
  }

  /**
   * Update node metrics
   */
  static async updateMetrics(id: string, metrics: z.infer<typeof NodeMetricsSchema>) {
    const validatedMetrics = NodeMetricsSchema.parse(metrics);
    
    const node = await prisma.ethereumNode.update({
      where: { id },
      data: {
        ...validatedMetrics,
        updatedAt: new Date()
      }
    });
    
    return node;
  }

  /**
   * Update node status
   */
  static async updateStatus(id: string, status: 'RUNNING' | 'STOPPED' | 'ERROR' | 'SYNCING') {
    const node = await prisma.ethereumNode.update({
      where: { id },
      data: {
        status,
        updatedAt: new Date()
      }
    });
    
    return node;
  }

  /**
   * Delete node
   */
  static async delete(id: string) {
    try {
      await prisma.ethereumNode.delete({
        where: { id }
      });
      
      return { success: true };
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new Error('Node not found');
      }
      throw error;
    }
  }

  /**
   * Get nodes by network
   */
  static async findByNetwork(networkId: string) {
    const nodes = await prisma.ethereumNode.findMany({
      where: { networkId },
      orderBy: { createdAt: 'desc' }
    });
    
    return nodes;
  }

  /**
   * Get node statistics
   */
  static async getStats(networkId?: string) {
    const where = networkId ? { networkId } : {};
    
    const [
      totalNodes,
      runningNodes,
      nodesByStatus,
      nodesByClient,
      nodesByRegion
    ] = await Promise.all([
      prisma.ethereumNode.count({ where }),
      prisma.ethereumNode.count({ where: { ...where, status: 'RUNNING' } }),
      prisma.ethereumNode.groupBy({
        by: ['status'],
        where,
        _count: true
      }),
      prisma.ethereumNode.groupBy({
        by: ['client'],
        where,
        _count: true
      }),
      prisma.ethereumNode.groupBy({
        by: ['region'],
        where,
        _count: true
      })
    ]);

    return {
      total: totalNodes,
      running: runningNodes,
      byStatus: nodesByStatus.reduce((acc, item) => {
        acc[item.status] = item._count;
        return acc;
      }, {} as Record<string, number>),
      byClient: nodesByClient.reduce((acc, item) => {
        acc[item.client] = item._count;
        return acc;
      }, {} as Record<string, number>),
      byRegion: nodesByRegion.reduce((acc, item) => {
        acc[item.region] = item._count;
        return acc;
      }, {} as Record<string, number>)
    };
  }

  /**
   * Get node health status
   */
  static async getHealthStatus(id: string) {
    const node = await prisma.ethereumNode.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        status: true,
        endpoint: true,
        uptime: true,
        cpuUsage: true,
        memoryUsage: true,
        diskUsage: true,
        updatedAt: true
      }
    });
    
    if (!node) {
      throw new Error('Node not found');
    }
    
    // Determine health based on metrics and last update
    const now = new Date();
    const lastUpdate = new Date(node.updatedAt);
    const minutesSinceUpdate = (now.getTime() - lastUpdate.getTime()) / (1000 * 60);
    
    let health: 'healthy' | 'warning' | 'critical' = 'healthy';
    const issues: string[] = [];
    
    if (minutesSinceUpdate > 5) {
      health = 'warning';
      issues.push('No recent metrics update');
    }
    
    if (node.status !== 'RUNNING') {
      health = 'critical';
      issues.push(`Node status: ${node.status}`);
    }
    
    if (node.cpuUsage > 90) {
      health = health === 'critical' ? 'critical' : 'warning';
      issues.push('High CPU usage');
    }
    
    if (node.memoryUsage > 90) {
      health = health === 'critical' ? 'critical' : 'warning';
      issues.push('High memory usage');
    }
    
    if (node.diskUsage > 85) {
      health = health === 'critical' ? 'critical' : 'warning';
      issues.push('High disk usage');
    }
    
    return {
      ...node,
      health,
      issues,
      lastUpdateMinutes: Math.round(minutesSinceUpdate)
    };
  }
}

export type CreateNodeInput = z.infer<typeof CreateNodeSchema>;
export type UpdateNodeInput = z.infer<typeof UpdateNodeSchema>;
export type NodeMetricsInput = z.infer<typeof NodeMetricsSchema>;