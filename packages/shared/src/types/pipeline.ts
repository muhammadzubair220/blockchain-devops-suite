import { z } from 'zod';

// Pipeline Status Enum
export const PipelineStatusSchema = z.enum([
  'pending',
  'running',
  'success',
  'failed',
  'cancelled',
  'skipped'
]);

export type PipelineStatus = z.infer<typeof PipelineStatusSchema>;

// Pipeline Stage Schema
export const PipelineStageSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  order: z.number().int().nonnegative(),
  status: PipelineStatusSchema,
  startedAt: z.date().optional(),
  completedAt: z.date().optional(),
  duration: z.number().nonnegative().optional(),
  logs: z.array(z.string()).default([]),
  artifacts: z.array(z.object({
    name: z.string(),
    url: z.string().url(),
    size: z.number().nonnegative(),
    type: z.string()
  })).default([]),
  environment: z.record(z.string()).optional()
});

export type PipelineStage = z.infer<typeof PipelineStageSchema>;

// Pipeline Trigger Schema
export const PipelineTriggerSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['webhook', 'schedule', 'manual', 'git_push', 'git_pr']),
  configuration: z.record(z.any()),
  enabled: z.boolean().default(true),
  createdAt: z.date()
});

export type PipelineTrigger = z.infer<typeof PipelineTriggerSchema>;

// Pipeline Run Schema
export const PipelineRunSchema = z.object({
  id: z.string().uuid(),
  pipelineId: z.string().uuid(),
  runNumber: z.number().int().positive(),
  status: PipelineStatusSchema,
  triggeredBy: z.object({
    type: z.enum(['user', 'webhook', 'schedule', 'api']),
    userId: z.string().uuid().optional(),
    metadata: z.record(z.any()).optional()
  }),
  stages: z.array(PipelineStageSchema),
  startedAt: z.date(),
  completedAt: z.date().optional(),
  duration: z.number().nonnegative().optional(),
  branch: z.string().optional(),
  commit: z.string().optional(),
  environment: z.record(z.string()).optional(),
  createdAt: z.date()
});

export type PipelineRun = z.infer<typeof PipelineRunSchema>;

// Pipeline Configuration Schema
export const PipelineConfigSchema = z.object({
  timeout: z.number().int().positive().default(3600), // 1 hour default
  retryPolicy: z.object({
    maxRetries: z.number().int().nonnegative().default(3),
    retryDelay: z.number().int().positive().default(60) // seconds
  }),
  notifications: z.object({
    onSuccess: z.array(z.string()).default([]),
    onFailure: z.array(z.string()).default([]),
    channels: z.array(z.enum(['email', 'slack', 'webhook'])).default([])
  }),
  security: z.object({
    requireApproval: z.boolean().default(false),
    approvers: z.array(z.string().uuid()).default([]),
    scanEnabled: z.boolean().default(true),
    blockOnVulnerabilities: z.boolean().default(true)
  }),
  resources: z.object({
    cpu: z.string().default('1'),
    memory: z.string().default('2Gi'),
    storage: z.string().default('10Gi')
  })
});

export type PipelineConfig = z.infer<typeof PipelineConfigSchema>;

// Main Pipeline Schema
export const PipelineSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  repository: z.object({
    url: z.string().url(),
    branch: z.string().default('main'),
    path: z.string().default('/')
  }),
  stages: z.array(PipelineStageSchema),
  triggers: z.array(PipelineTriggerSchema),
  status: PipelineStatusSchema,
  lastRun: PipelineRunSchema.optional(),
  configuration: PipelineConfigSchema,
  tags: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  createdBy: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export type Pipeline = z.infer<typeof PipelineSchema>;