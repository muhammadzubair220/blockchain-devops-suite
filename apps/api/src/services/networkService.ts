import { Web3 } from 'web3';
import { NetworkModel, CreateNetworkInput, UpdateNetworkInput } from '../models/network';
import { NodeModel } from '../models/node';
import { NetworkStatus } from '@ethereum-devops/shared';

export class NetworkService {
  private web3Instances: Map<string, Web3> = new Map();

  /**
   * Create a new Ethereum network
   */
  async createNetwork(data: CreateNetworkInput, userId: string) {
    try {
      // Validate RPC endpoint by attempting connection
      await this.validateRpcEndpoint(data.rpcEndpoint);
      
      const network = await NetworkModel.create(data);
      
      // Initialize Web3 instance for this network
      this.initializeWeb3Instance(network.id, data.rpcEndpoint);
      
      return {
        success: true,
        data: network,
        message: 'Network created successfully'
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_CREATION_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Get network by ID with real-time metrics
   */
  async getNetwork(id: string) {
    try {
      const network = await NetworkModel.findById(id);
      
      // Fetch real-time metrics if network is active
      if (network.status === 'ACTIVE') {
        const metrics = await this.fetchNetworkMetrics(id);
        if (metrics) {
          await NetworkModel.updateMetrics(id, metrics);
          Object.assign(network, metrics);
        }
      }
      
      return {
        success: true,
        data: network
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_NOT_FOUND',
          message: error.message
        }
      };
    }
  }

  /**
   * List networks with filtering and pagination
   */
  async listNetworks(options: {
    page?: number;
    limit?: number;
    networkType?: string;
    status?: string;
    search?: string;
  }) {
    try {
      const result = await NetworkModel.list(options);
      
      return {
        success: true,
        data: result.networks,
        meta: {
          pagination: result.pagination,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_LIST_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Update network configuration
   */
  async updateNetwork(id: string, data: UpdateNetworkInput) {
    try {
      // Validate new RPC endpoint if provided
      if (data.rpcEndpoint) {
        await this.validateRpcEndpoint(data.rpcEndpoint);
        
        // Update Web3 instance
        this.initializeWeb3Instance(id, data.rpcEndpoint);
      }
      
      const network = await NetworkModel.update(id, data);
      
      return {
        success: true,
        data: network,
        message: 'Network updated successfully'
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_UPDATE_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Delete network and all associated resources
   */
  async deleteNetwork(id: string) {
    try {
      // Remove Web3 instance
      this.web3Instances.delete(id);
      
      await NetworkModel.delete(id);
      
      return {
        success: true,
        message: 'Network deleted successfully'
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_DELETE_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Start network monitoring
   */
  async startNetworkMonitoring(id: string) {
    try {
      const network = await NetworkModel.findById(id);
      
      if (!this.web3Instances.has(id)) {
        this.initializeWeb3Instance(id, network.rpcEndpoint);
      }
      
      await NetworkModel.updateStatus(id, 'ACTIVE');
      
      // Start periodic metrics collection
      this.startMetricsCollection(id);
      
      return {
        success: true,
        message: 'Network monitoring started'
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'MONITORING_START_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Stop network monitoring
   */
  async stopNetworkMonitoring(id: string) {
    try {
      await NetworkModel.updateStatus(id, 'INACTIVE');
      
      // Stop metrics collection
      this.stopMetricsCollection(id);
      
      return {
        success: true,
        message: 'Network monitoring stopped'
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'MONITORING_STOP_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Get network statistics
   */
  async getNetworkStats() {
    try {
      const stats = await NetworkModel.getStats();
      
      return {
        success: true,
        data: stats
      };
    } catch (error: any) {
      return {
        success: false,
        error: {
          code: 'STATS_FETCH_FAILED',
          message: error.message
        }
      };
    }
  }

  /**
   * Validate RPC endpoint connectivity
   */
  private async validateRpcEndpoint(rpcEndpoint: string): Promise<void> {
    try {
      const web3 = new Web3(rpcEndpoint);
      
      // Test connection by getting chain ID
      const chainId = await web3.eth.getChainId();
      
      if (!chainId) {
        throw new Error('Unable to connect to RPC endpoint');
      }
    } catch (error: any) {
      throw new Error(`RPC endpoint validation failed: ${error.message}`);
    }
  }

  /**
   * Initialize Web3 instance for network
   */
  private initializeWeb3Instance(networkId: string, rpcEndpoint: string) {
    try {
      const web3 = new Web3(rpcEndpoint);
      this.web3Instances.set(networkId, web3);
    } catch (error: any) {
      console.error(`Failed to initialize Web3 for network ${networkId}:`, error);
    }
  }

  /**
   * Fetch real-time network metrics
   */
  private async fetchNetworkMetrics(networkId: string) {
    try {
      const web3 = this.web3Instances.get(networkId);
      if (!web3) return null;

      const [
        blockNumber,
        gasPrice,
        peerCount
      ] = await Promise.all([
        web3.eth.getBlockNumber(),
        web3.eth.getGasPrice(),
        web3.eth.net.getPeerCount().catch(() => 0)
      ]);

      const latestBlock = await web3.eth.getBlock(blockNumber);
      const blockTime = latestBlock ? Number(latestBlock.timestamp) : 0;
      const previousBlock = await web3.eth.getBlock(blockNumber - BigInt(1));
      const currentBlockTime = previousBlock ? 
        blockTime - Number(previousBlock.timestamp) : 0;

      return {
        blockHeight: blockNumber,
        currentBlockTime,
        gasPrice: gasPrice.toString(),
        peerCount: Number(peerCount),
        syncProgress: 100 // Assume synced if we can fetch data
      };
    } catch (error: any) {
      console.error(`Failed to fetch metrics for network ${networkId}:`, error);
      return null;
    }
  }

  /**
   * Start periodic metrics collection
   */
  private startMetricsCollection(networkId: string) {
    // Implementation would use a job queue or scheduler
    // For now, we'll use a simple interval
    const interval = setInterval(async () => {
      const metrics = await this.fetchNetworkMetrics(networkId);
      if (metrics) {
        await NetworkModel.updateMetrics(networkId, metrics);
      }
    }, 30000); // Every 30 seconds

    // Store interval reference for cleanup
    (global as any).metricsIntervals = (global as any).metricsIntervals || new Map();
    (global as any).metricsIntervals.set(networkId, interval);
  }

  /**
   * Stop metrics collection
   */
  private stopMetricsCollection(networkId: string) {
    const intervals = (global as any).metricsIntervals;
    if (intervals && intervals.has(networkId)) {
      clearInterval(intervals.get(networkId));
      intervals.delete(networkId);
    }
  }
}

export const networkService = new NetworkService();