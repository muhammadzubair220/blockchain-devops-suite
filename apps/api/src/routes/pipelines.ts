import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authorize } from '../middleware/auth';
import { catchAsync } from '../middleware/errorHandler';
import { notifyPipelineStatus } from '../services/websocketService';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const CreatePipelineSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  repositoryUrl: z.string().url(),
  repositoryBranch: z.string().default('main'),
  repositoryPath: z.string().default('/'),
  networkId: z.string().uuid().optional(),
  tags: z.array(z.string()).default([]),
  configuration: z.object({
    timeout: z.number().int().positive().default(3600),
    maxRetries: z.number().int().nonnegative().default(3),
    retryDelay: z.number().int().positive().default(60),
    requireApproval: z.boolean().default(false),
    scanEnabled: z.boolean().default(true),
    blockOnVulns: z.boolean().default(true),
    cpu: z.string().default('1'),
    memory: z.string().default('2Gi'),
    storage: z.string().default('10Gi')
  }).optional()
});

const UpdatePipelineSchema = CreatePipelineSchema.partial();

const CreatePipelineStageSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  order: z.number().int().nonnegative(),
  environment: z.record(z.string()).optional()
});

const TriggerPipelineSchema = z.object({
  branch: z.string().optional(),
  commit: z.string().optional(),
  environment: z.record(z.string()).optional()
});

const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
  status: z.enum(['PENDING', 'RUNNING', 'SUCCESS', 'FAILED', 'CANCELLED', 'SKIPPED']).optional(),
  networkId: z.string().uuid().optional()
});

/**
 * GET /api/v1/pipelines
 * List all pipelines with pagination and filtering
 */
router.get('/', catchAsync(async (req: Request, res: Response) => {
  const query = PaginationSchema.parse(req.query);
  
  const where: any = {
    isActive: true
  };

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } }
    ];
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.networkId) {
    where.networkId = query.networkId;
  }

  const [pipelines, total] = await Promise.all([
    prisma.pipeline.findMany({
      where,
      include: {
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        network: {
          select: { id: true, name: true, chainId: true }
        },
        lastRun: {
          select: {
            id: true,
            runNumber: true,
            status: true,
            startedAt: true,
            completedAt: true,
            duration: true
          }
        },
        _count: {
          select: {
            runs: true,
            stages: true
          }
        }
      },
      orderBy: { createdAt: query.sortOrder },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    }),
    prisma.pipeline.count({ where })
  ]);

  res.json({
    success: true,
    data: pipelines,
    meta: {
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit)
      },
      timestamp: new Date().toISOString()
    }
  });
}));

/**
 * POST /api/v1/pipelines
 * Create a new pipeline
 */
router.post('/', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const pipelineData = CreatePipelineSchema.parse(req.body);
  
  const pipeline = await prisma.pipeline.create({
    data: {
      ...pipelineData,
      createdById: req.user!.id,
      status: 'PENDING'
    },
    include: {
      createdBy: {
        select: { id: true, name: true, email: true }
      },
      network: {
        select: { id: true, name: true, chainId: true }
      }
    }
  });

  // Notify WebSocket clients
  notifyPipelineStatus(pipeline.id, 'created', {
    action: 'created',
    pipeline: {
      id: pipeline.id,
      name: pipeline.name,
      status: pipeline.status
    }
  });

  res.status(201).json({
    success: true,
    data: { pipeline },
    message: 'Pipeline created successfully'
  });
}));

/**
 * GET /api/v1/pipelines/:id
 * Get a specific pipeline by ID
 */
router.get('/:id', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const pipeline = await prisma.pipeline.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: { id: true, name: true, email: true }
      },
      network: {
        select: { id: true, name: true, chainId: true }
      },
      stages: {
        orderBy: { order: 'asc' },
        include: {
          artifacts: true
        }
      },
      runs: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          stages: {
            include: {
              stage: {
                select: { name: true, order: true }
              }
            }
          }
        }
      },
      triggers: true
    }
  });

  if (!pipeline) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'PIPELINE_NOT_FOUND',
        message: 'Pipeline not found'
      }
    });
  }

  res.json({
    success: true,
    data: { pipeline }
  });
}));

/**
 * PUT /api/v1/pipelines/:id
 * Update a pipeline
 */
router.put('/:id', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updateData = UpdatePipelineSchema.parse(req.body);
  
  const pipeline = await prisma.pipeline.update({
    where: { id },
    data: updateData,
    include: {
      createdBy: {
        select: { id: true, name: true, email: true }
      },
      network: {
        select: { id: true, name: true, chainId: true }
      }
    }
  });

  // Notify WebSocket clients
  notifyPipelineStatus(pipeline.id, 'updated', {
    action: 'updated',
    pipeline: {
      id: pipeline.id,
      name: pipeline.name,
      status: pipeline.status
    }
  });

  res.json({
    success: true,
    data: { pipeline },
    message: 'Pipeline updated successfully'
  });
}));

/**
 * DELETE /api/v1/pipelines/:id
 * Delete a pipeline (soft delete by setting isActive to false)
 */
router.delete('/:id', authorize(['ADMIN']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const pipeline = await prisma.pipeline.update({
    where: { id },
    data: { isActive: false }
  });

  // Notify WebSocket clients
  notifyPipelineStatus(id, 'deleted', {
    action: 'deleted',
    pipeline: {
      id: pipeline.id,
      name: pipeline.name
    }
  });

  res.json({
    success: true,
    message: 'Pipeline deleted successfully'
  });
}));

/**
 * POST /api/v1/pipelines/:id/trigger
 * Trigger a pipeline run
 */
router.post('/:id/trigger', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const triggerData = TriggerPipelineSchema.parse(req.body);
  
  // Get pipeline with stages
  const pipeline = await prisma.pipeline.findUnique({
    where: { id },
    include: {
      stages: {
        orderBy: { order: 'asc' }
      }
    }
  });

  if (!pipeline) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'PIPELINE_NOT_FOUND',
        message: 'Pipeline not found'
      }
    });
  }

  // Get next run number
  const lastRun = await prisma.pipelineRun.findFirst({
    where: { pipelineId: id },
    orderBy: { runNumber: 'desc' }
  });

  const runNumber = (lastRun?.runNumber || 0) + 1;

  // Create pipeline run
  const pipelineRun = await prisma.pipelineRun.create({
    data: {
      pipelineId: id,
      runNumber,
      status: 'PENDING',
      triggeredByType: 'USER',
      triggeredById: req.user!.id,
      startedAt: new Date(),
      branch: triggerData.branch,
      commit: triggerData.commit,
      environment: triggerData.environment,
      stages: {
        create: pipeline.stages.map(stage => ({
          stageId: stage.id,
          status: 'PENDING'
        }))
      }
    },
    include: {
      stages: {
        include: {
          stage: true
        }
      }
    }
  });

  // Update pipeline status and last run
  await prisma.pipeline.update({
    where: { id },
    data: {
      status: 'RUNNING',
      lastRun: {
        connect: { id: pipelineRun.id }
      }
    }
  });

  // Notify WebSocket clients
  notifyPipelineStatus(id, 'triggered', {
    action: 'triggered',
    run: {
      id: pipelineRun.id,
      runNumber: pipelineRun.runNumber,
      status: pipelineRun.status
    }
  });

  res.json({
    success: true,
    data: { pipelineRun },
    message: 'Pipeline triggered successfully'
  });
}));

/**
 * GET /api/v1/pipelines/:id/runs
 * Get pipeline runs
 */
router.get('/:id/runs', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const query = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    status: z.enum(['PENDING', 'RUNNING', 'SUCCESS', 'FAILED', 'CANCELLED', 'SKIPPED']).optional()
  }).parse(req.query);

  const where: any = { pipelineId: id };
  if (query.status) {
    where.status = query.status;
  }

  const [runs, total] = await Promise.all([
    prisma.pipelineRun.findMany({
      where,
      include: {
        stages: {
          include: {
            stage: {
              select: { name: true, order: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    }),
    prisma.pipelineRun.count({ where })
  ]);

  res.json({
    success: true,
    data: runs,
    meta: {
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        pages: Math.ceil(total / query.limit)
      },
      timestamp: new Date().toISOString()
    }
  });
}));

/**
 * GET /api/v1/pipelines/:id/runs/:runId
 * Get a specific pipeline run
 */
router.get('/:id/runs/:runId', catchAsync(async (req: Request, res: Response) => {
  const { runId } = req.params;
  
  const run = await prisma.pipelineRun.findUnique({
    where: { id: runId },
    include: {
      pipeline: {
        select: { id: true, name: true }
      },
      stages: {
        include: {
          stage: true
        },
        orderBy: { stage: { order: 'asc' } }
      }
    }
  });

  if (!run) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'PIPELINE_RUN_NOT_FOUND',
        message: 'Pipeline run not found'
      }
    });
  }

  res.json({
    success: true,
    data: { run }
  });
}));

/**
 * POST /api/v1/pipelines/:id/runs/:runId/cancel
 * Cancel a pipeline run
 */
router.post('/:id/runs/:runId/cancel', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id, runId } = req.params;
  
  const run = await prisma.pipelineRun.update({
    where: { id: runId },
    data: {
      status: 'CANCELLED',
      completedAt: new Date(),
      duration: 0 // Will be calculated based on startedAt and completedAt
    }
  });

  // Update pipeline status
  await prisma.pipeline.update({
    where: { id },
    data: { status: 'CANCELLED' }
  });

  // Notify WebSocket clients
  notifyPipelineStatus(id, 'cancelled', {
    action: 'cancelled',
    run: {
      id: run.id,
      runNumber: run.runNumber,
      status: run.status
    }
  });

  res.json({
    success: true,
    message: 'Pipeline run cancelled successfully'
  });
}));

/**
 * POST /api/v1/pipelines/:id/stages
 * Add a stage to a pipeline
 */
router.post('/:id/stages', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const stageData = CreatePipelineStageSchema.parse(req.body);
  
  const stage = await prisma.pipelineStage.create({
    data: {
      ...stageData,
      pipelineId: id,
      status: 'PENDING'
    }
  });

  res.status(201).json({
    success: true,
    data: { stage },
    message: 'Pipeline stage created successfully'
  });
}));

/**
 * GET /api/v1/pipelines/stats
 * Get pipeline statistics
 */
router.get('/stats', catchAsync(async (req: Request, res: Response) => {
  const [
    totalPipelines,
    activePipelines,
    runningPipelines,
    pipelinesByStatus,
    recentRuns
  ] = await Promise.all([
    prisma.pipeline.count({ where: { isActive: true } }),
    prisma.pipeline.count({ where: { isActive: true, status: { not: 'PENDING' } } }),
    prisma.pipeline.count({ where: { status: 'RUNNING' } }),
    prisma.pipeline.groupBy({
      by: ['status'],
      where: { isActive: true },
      _count: true
    }),
    prisma.pipelineRun.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        pipeline: {
          select: { name: true }
        }
      }
    })
  ]);

  const stats = {
    total: totalPipelines,
    active: activePipelines,
    running: runningPipelines,
    byStatus: pipelinesByStatus.reduce((acc, item) => {
      acc[item.status] = item._count;
      return acc;
    }, {} as Record<string, number>),
    recentRuns
  };

  res.json({
    success: true,
    data: { stats }
  });
}));

export default router;