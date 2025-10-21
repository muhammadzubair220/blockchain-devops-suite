import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { 
  EthereumNetworkSchema, 
  EthereumNodeSchema, 
  NetworkStatus, 
  NetworkType, 
  ConsensusType 
} from '@ethereum-devops/shared';

const prisma = new PrismaClient();

// Enhanced validation schemas with database constraints
export const CreateNetworkSchema = z.object({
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

export const UpdateNetworkSchema = CreateNetworkSchema.partial();

export const NetworkMetricsSchema = z.object({
  blockHeight: z.bigint().nonnegative(),
  currentBlockTime: z.number().positive(),
  gasPrice: z.string().regex(/^\d+$/),
  difficulty: z.string().optional(),
  hashRate: z.string().optional(),
  validatorCount: z.number().int().nonnegative().optional(),
  activeValidators: z.number().int().nonnegative().optional(),
  peerCount: z.number().int().nonnegative(),
  syncProgress: z.number().min(0).max(100)
});

export class NetworkModel {
  /**
   * Create a new Ethereum network
   */
  static async create(data: z.infer<typeof CreateNetworkSchema>) {
    const validatedData = CreateNetworkSchema.parse(data);
    
    try {
      const network = await prisma.ethereumNetwork.create({
        data: {
          ...validatedData,
          status: 'INACTIVE',
          blockHeight: BigInt(0),
          currentBlockTime: 0,
          gasPrice: '0',
          peerCount: 0,
          syncProgress: 0,
          lastUpdated: new Date()
        },
        include: {
          nodes: true
        }
      });
      
      return network;
    } catch (error: any) {
      if (error.code === 'P2002') {
        if (error.meta?.target?.includes('name')) {
          throw new Error('Network name already exists');
        }
        if (error.meta?.target?.includes('chainId')) {
          throw new Error('Chain ID already exists');
        }
      }
      throw error;
    }
  }

  /**
   * Get network by ID
   */
  static async findById(id: string) {
    const network = await prisma.ethereumNetwork.findUnique({
      where: { id },
      include: {
        nodes: true,
        deployments: {
          include: {
            createdBy: {
              select: { id: true, name: true, email: true }
            }
          }
        },
        pipelines: {
          include: {
            createdBy: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    });
    
    if (!network) {
      throw new Error('Network not found');
    }
    
    return network;
  }

  /**
   * Get network by chain ID
   */
  static async findByChainId(chainId: number) {
    return await prisma.ethereumNetwork.findUnique({
      where: { chainId },
      include: {
        nodes: true
      }
    });
  }

  /**
   * List all networks with pagination
   */
  static async list(options: {
    page?: number;
    limit?: number;
    networkType?: NetworkType;
    status?: NetworkStatus;
    search?: string;
  } = {}) {
    const { page = 1, limit = 10, networkType, status, search } = options;
    const skip = (page - 1) * limit;

    const where: any = {};
    
    if (networkType) {
      where.networkType = networkType;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { chainId: { equals: parseInt(search) || undefined } }
      ];
    }

    const [networks, total] = await Promise.all([
      prisma.ethereumNetwork.findMany({
        where,
        include: {
          nodes: true,
          _count: {
            select: {
              deployments: true,
              pipelines: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.ethereumNetwork.count({ where })
    ]);

    return {
      networks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Update network
   */
  static async update(id: string, data: z.infer<typeof UpdateNetworkSchema>) {
    const validatedData = UpdateNetworkSchema.parse(data);
    
    try {
      const network = await prisma.ethereumNetwork.update({
        where: { id },
        data: {
          ...validatedData,
          updatedAt: new Date()
        },
        include: {
          nodes: true
        }
      });
      
      return network;
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new Error('Network not found');
      }
      if (error.code === 'P2002') {
        if (error.meta?.target?.includes('name')) {
          throw new Error('Network name already exists');
        }
        if (error.meta?.target?.includes('chainId')) {
          throw new Error('Chain ID already exists');
        }
      }
      throw error;
    }
  }

  /**
   * Update network metrics
   */
  static async updateMetrics(id: string, metrics: z.infer<typeof NetworkMetricsSchema>) {
    const validatedMetrics = NetworkMetricsSchema.parse(metrics);
    
    const network = await prisma.ethereumNetwork.update({
      where: { id },
      data: {
        blockHeight: validatedMetrics.blockHeight,
        currentBlockTime: validatedMetrics.currentBlockTime,
        gasPrice: validatedMetrics.gasPrice,
        difficulty: validatedMetrics.difficulty,
        hashRate: validatedMetrics.hashRate,
        validatorCount: validatedMetrics.validatorCount,
        activeValidators: validatedMetrics.activeValidators,
        peerCount: validatedMetrics.peerCount,
        syncProgress: validatedMetrics.syncProgress,
        lastUpdated: new Date()
      }
    });
    
    return network;
  }

  /**
   * Update network status
   */
  static async updateStatus(id: string, status: NetworkStatus) {
    const network = await prisma.ethereumNetwork.update({
      where: { id },
      data: {
        status,
        lastUpdated: new Date()
      }
    });
    
    return network;
  }

  /**
   * Delete network
   */
  static async delete(id: string) {
    try {
      await prisma.ethereumNetwork.delete({
        where: { id }
      });
      
      return { success: true };
    } catch (error: any) {
      if (error.code === 'P2025') {
        throw new Error('Network not found');
      }
      throw error;
    }
  }

  /**
   * Get network statistics
   */
  static async getStats() {
    const [
      totalNetworks,
      activeNetworks,
      networksByType,
      networksByStatus
    ] = await Promise.all([
      prisma.ethereumNetwork.count(),
      prisma.ethereumNetwork.count({ where: { status: 'ACTIVE' } }),
      prisma.ethereumNetwork.groupBy({
        by: ['networkType'],
        _count: true
      }),
      prisma.ethereumNetwork.groupBy({
        by: ['status'],
        _count: true
      })
    ]);

    return {
      total: totalNetworks,
      active: activeNetworks,
      byType: networksByType.reduce((acc, item) => {
        acc[item.networkType] = item._count;
        return acc;
      }, {} as Record<string, number>),
      byStatus: networksByStatus.reduce((acc, item) => {
        acc[item.status] = item._count;
        return acc;
      }, {} as Record<string, number>)
    };
  }
}

export type CreateNetworkInput = z.infer<typeof CreateNetworkSchema>;
export type UpdateNetworkInput = z.infer<typeof UpdateNetworkSchema>;
export type NetworkMetricsInput = z.infer<typeof NetworkMetricsSchema>;