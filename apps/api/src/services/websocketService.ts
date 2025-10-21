import { Server as SocketIOServer, Socket } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || (() => {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  return 'dev-jwt-secret-change-in-production';
})();

// WebSocket event types
export enum WebSocketEvents {
  // Connection events
  CONNECT = 'connect',
  DISCONNECT = 'disconnect',
  AUTHENTICATE = 'authenticate',
  
  // Network events
  NETWORK_UPDATE = 'network-update',
  NETWORK_STATUS_CHANGE = 'network-status-change',
  NODE_STATUS_CHANGE = 'node-status-change',
  
  // Pipeline events
  PIPELINE_STATUS = 'pipeline-status',
  PIPELINE_STARTED = 'pipeline-started',
  PIPELINE_COMPLETED = 'pipeline-completed',
  PIPELINE_FAILED = 'pipeline-failed',
  
  // Security events
  SECURITY_ALERT = 'security-alert',
  VULNERABILITY_DETECTED = 'vulnerability-detected',
  COMPLIANCE_VIOLATION = 'compliance-violation',
  
  // Deployment events
  DEPLOYMENT_STATUS = 'deployment-status',
  DEPLOYMENT_STARTED = 'deployment-started',
  DEPLOYMENT_COMPLETED = 'deployment-completed',
  DEPLOYMENT_FAILED = 'deployment-failed',
  
  // System events
  SYSTEM_ALERT = 'system-alert',
  RESOURCE_USAGE = 'resource-usage',
  
  // User events
  USER_ACTIVITY = 'user-activity',
  NOTIFICATION = 'notification',
}

// WebSocket message interface
interface WebSocketMessage {
  event: WebSocketEvents;
  data: any;
  timestamp: string;
  userId?: string;
  metadata?: {
    source: string;
    version: string;
    correlationId?: string;
  };
}

// Authenticated socket interface
interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
  isAuthenticated?: boolean;
}

// WebSocket service class
export class WebSocketService {
  private io: SocketIOServer;
  private prisma: PrismaClient;
  private authenticatedSockets: Map<string, AuthenticatedSocket> = new Map();

  constructor(io: SocketIOServer, prisma: PrismaClient) {
    this.io = io;
    this.prisma = prisma;
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  // Setup authentication middleware
  private setupMiddleware(): void {
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
        
        if (!token) {
          return next(new Error('Authentication token required'));
        }

        // Verify JWT token
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        
        // Get user from database
        const user = await this.prisma.user.findUnique({
          where: { id: decoded.userId },
          select: { id: true, role: true, name: true }
        });

        if (!user) {
          return next(new Error('User not found'));
        }

        // Add user info to socket
        socket.userId = user.id;
        socket.userRole = user.role;
        socket.isAuthenticated = true;

        next();
      } catch (error: any) {
        console.error('WebSocket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  // Setup event handlers
  private setupEventHandlers(): void {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log(`WebSocket client connected: ${socket.id} (User: ${socket.userId})`);
      
      // Store authenticated socket
      if (socket.userId) {
        this.authenticatedSockets.set(socket.userId, socket);
      }

      // Join user-specific room
      if (socket.userId) {
        socket.join(`user:${socket.userId}`);
      }

      // Join role-specific room
      if (socket.userRole) {
        socket.join(`role:${socket.userRole}`);
      }

      // Handle subscription to specific channels
      socket.on('subscribe', (channels: string[]) => {
        this.handleSubscription(socket, channels);
      });

      // Handle unsubscription from channels
      socket.on('unsubscribe', (channels: string[]) => {
        this.handleUnsubscription(socket, channels);
      });

      // Handle ping/pong for connection health
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: new Date().toISOString() });
      });

      // Handle disconnect
      socket.on('disconnect', (reason) => {
        console.log(`WebSocket client disconnected: ${socket.id} (User: ${socket.userId}) - Reason: ${reason}`);
        
        if (socket.userId) {
          this.authenticatedSockets.delete(socket.userId);
        }
      });
    });
  }

  // Handle channel subscription
  private handleSubscription(socket: AuthenticatedSocket, channels: string[]): void {
    channels.forEach(channel => {
      // Validate channel access based on user role
      if (this.canAccessChannel(socket, channel)) {
        socket.join(channel);
        console.log(`User ${socket.userId} subscribed to channel: ${channel}`);
      } else {
        socket.emit('error', {
          message: `Access denied to channel: ${channel}`,
          code: 'CHANNEL_ACCESS_DENIED'
        });
      }
    });
  }

  // Handle channel unsubscription
  private handleUnsubscription(socket: AuthenticatedSocket, channels: string[]): void {
    channels.forEach(channel => {
      socket.leave(channel);
      console.log(`User ${socket.userId} unsubscribed from channel: ${channel}`);
    });
  }

  // Check if user can access channel
  private canAccessChannel(socket: AuthenticatedSocket, channel: string): boolean {
    // Admin can access all channels
    if (socket.userRole === 'ADMIN') {
      return true;
    }

    // Define channel access rules
    const channelRules: { [key: string]: string[] } = {
      'networks': ['ADMIN', 'DEVELOPER', 'VIEWER'],
      'pipelines': ['ADMIN', 'DEVELOPER'],
      'security': ['ADMIN', 'DEVELOPER'],
      'deployments': ['ADMIN', 'DEVELOPER'],
      'analytics': ['ADMIN', 'DEVELOPER', 'VIEWER'],
      'system': ['ADMIN'],
    };

    const allowedRoles = channelRules[channel] || [];
    return allowedRoles.includes(socket.userRole || '');
  }

  // Broadcast message to all connected clients
  public broadcast(event: WebSocketEvents, data: any, metadata?: any): void {
    const message: WebSocketMessage = {
      event,
      data,
      timestamp: new Date().toISOString(),
      metadata: {
        source: 'server',
        version: '1.0.0',
        ...metadata,
      },
    };

    this.io.emit(event, message);
  }

  // Send message to specific user
  public sendToUser(userId: string, event: WebSocketEvents, data: any): void {
    const message: WebSocketMessage = {
      event,
      data,
      timestamp: new Date().toISOString(),
      userId,
      metadata: {
        source: 'server',
        version: '1.0.0',
      },
    };

    this.io.to(`user:${userId}`).emit(event, message);
  }

  // Send message to users with specific role
  public sendToRole(role: string, event: WebSocketEvents, data: any): void {
    const message: WebSocketMessage = {
      event,
      data,
      timestamp: new Date().toISOString(),
      metadata: {
        source: 'server',
        version: '1.0.0',
      },
    };

    this.io.to(`role:${role}`).emit(event, message);
  }

  // Send message to specific channel
  public sendToChannel(channel: string, event: WebSocketEvents, data: any): void {
    const message: WebSocketMessage = {
      event,
      data,
      timestamp: new Date().toISOString(),
      metadata: {
        source: 'server',
        version: '1.0.0',
      },
    };

    this.io.to(channel).emit(event, message);
  }

  // Get connected users count
  public getConnectedUsersCount(): number {
    return this.authenticatedSockets.size;
  }

  // Get connected users
  public getConnectedUsers(): string[] {
    return Array.from(this.authenticatedSockets.keys());
  }

  // Check if user is connected
  public isUserConnected(userId: string): boolean {
    return this.authenticatedSockets.has(userId);
  }
}

// Global WebSocket service instance
let webSocketService: WebSocketService;

// Setup WebSocket service
export const setupWebSocket = (io: SocketIOServer, prisma: PrismaClient): WebSocketService => {
  webSocketService = new WebSocketService(io, prisma);
  return webSocketService;
};

// Get WebSocket service instance
export const getWebSocketService = (): WebSocketService => {
  if (!webSocketService) {
    throw new Error('WebSocket service not initialized');
  }
  return webSocketService;
};

// Utility functions for common WebSocket operations
export const notifyNetworkUpdate = (networkId: string, data: any): void => {
  webSocketService?.sendToChannel('networks', WebSocketEvents.NETWORK_UPDATE, {
    networkId,
    ...data,
  });
};

export const notifyPipelineStatus = (pipelineId: string, status: string, data: any): void => {
  webSocketService?.sendToChannel('pipelines', WebSocketEvents.PIPELINE_STATUS, {
    pipelineId,
    status,
    ...data,
  });
};

export const notifySecurityAlert = (severity: string, data: any): void => {
  // Send to admins and developers only
  webSocketService?.sendToRole('ADMIN', WebSocketEvents.SECURITY_ALERT, { severity, ...data });
  webSocketService?.sendToRole('DEVELOPER', WebSocketEvents.SECURITY_ALERT, { severity, ...data });
};

export const notifyDeploymentStatus = (deploymentId: string, status: string, data: any): void => {
  webSocketService?.sendToChannel('deployments', WebSocketEvents.DEPLOYMENT_STATUS, {
    deploymentId,
    status,
    ...data,
  });
};

export const notifyUserActivity = (userId: string, activity: string, data: any): void => {
  webSocketService?.sendToUser(userId, WebSocketEvents.USER_ACTIVITY, {
    activity,
    ...data,
  });
};