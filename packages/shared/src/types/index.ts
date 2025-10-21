// Network types
export * from './network';

// Pipeline types
export * from './pipeline';

// Security types
export * from './security';

// Common utility types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    timestamp: string;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filter?: Record<string, any>;
}

export interface WebSocketMessage<T = any> {
  type: string;
  channel: string;
  data: T;
  timestamp: string;
  id?: string;
}

// User and Authentication types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'developer' | 'viewer';
  avatar?: string;
  preferences: {
    theme: 'light' | 'dark';
    notifications: boolean;
    timezone: string;
  };
  web3Address?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

// Deployment types
export interface Deployment {
  id: string;
  name: string;
  environment: 'development' | 'staging' | 'production';
  status: 'pending' | 'deploying' | 'deployed' | 'failed' | 'rolled_back';
  version: string;
  pipelineId: string;
  resources: {
    cpu: string;
    memory: string;
    replicas: number;
  };
  healthCheck: {
    endpoint: string;
    status: 'healthy' | 'unhealthy' | 'unknown';
    lastCheck: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}