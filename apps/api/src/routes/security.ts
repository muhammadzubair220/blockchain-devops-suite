import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authorize } from '../middleware/auth';
import { catchAsync } from '../middleware/errorHandler';
import { notifySecurityAlert } from '../services/websocketService';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const CreateSecurityScanSchema = z.object({
  name: z.string().min(1).max(100),
  targetType: z.enum(['REPOSITORY', 'CONTAINER', 'INFRASTRUCTURE', 'APPLICATION']),
  targetIdentifier: z.string().min(1),
  targetVersion: z.string().optional(),
  targetBranch: z.string().optional(),
  scanType: z.enum(['SAST', 'DAST', 'CONTAINER', 'IAC', 'DEPENDENCY', 'SECRET', 'COMPLIANCE']),
  scannerName: z.string().min(1),
  scannerVersion: z.string().min(1),
  scannerConfig: z.record(z.any()).optional(),
  pipelineId: z.string().uuid().optional(),
  environment: z.string().optional(),
  tags: z.array(z.string()).default([])
});

const CreateVulnerabilitySchema = z.object({
  cveId: z.string().optional(),
  title: z.string().min(1),
  description: z.string().min(1),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  score: z.number().min(0).max(10).optional(),
  category: z.string().min(1),
  component: z.string().optional(),
  version: z.string().optional(),
  fixedVersion: z.string().optional(),
  file: z.string().optional(),
  line: z.number().int().positive().optional(),
  column: z.number().int().positive().optional(),
  references: z.array(z.string().url()).default([]),
  remediation: z.string().optional(),
  remediationEffort: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional()
});

const UpdateVulnerabilityStatusSchema = z.object({
  status: z.enum(['OPEN', 'FIXED', 'IGNORED', 'FALSE_POSITIVE'])
});

const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
  scanType: z.enum(['SAST', 'DAST', 'CONTAINER', 'IAC', 'DEPENDENCY', 'SECRET', 'COMPLIANCE']).optional(),
  status: z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED']).optional(),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional()
});

/**
 * GET /api/v1/security/scans
 * List all security scans with pagination and filtering
 */
router.get('/scans', catchAsync(async (req: Request, res: Response) => {
  const query = PaginationSchema.parse(req.query);
  
  const where: any = {};

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { targetIdentifier: { contains: query.search, mode: 'insensitive' } }
    ];
  }

  if (query.scanType) {
    where.scanType = query.scanType;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.severity) {
    where.severity = query.severity;
  }

  const [scans, total] = await Promise.all([
    prisma.securityScan.findMany({
      where,
      include: {
        triggeredBy: {
          select: { id: true, name: true, email: true }
        },
        _count: {
          select: {
            vulnerabilities: true
          }
        }
      },
      orderBy: { createdAt: query.sortOrder },
      skip: (query.page - 1) * query.limit,
      take: query.limit
    }),
    prisma.securityScan.count({ where })
  ]);

  res.json({
    success: true,
    data: scans,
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
 * POST /api/v1/security/scans
 * Create a new security scan
 */
router.post('/scans', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const scanData = CreateSecurityScanSchema.parse(req.body);
  
  const scan = await prisma.securityScan.create({
    data: {
      ...scanData,
      status: 'PENDING',
      severity: 'LOW', // Will be updated based on findings
      triggeredById: req.user!.id,
      startedAt: new Date()
    },
    include: {
      triggeredBy: {
        select: { id: true, name: true, email: true }
      }
    }
  });

  // Notify WebSocket clients
  notifySecurityAlert('info', {
    action: 'scan_created',
    scan: {
      id: scan.id,
      name: scan.name,
      scanType: scan.scanType,
      status: scan.status
    }
  });

  res.status(201).json({
    success: true,
    data: { scan },
    message: 'Security scan created successfully'
  });
}));

/**
 * GET /api/v1/security/scans/:id
 * Get a specific security scan by ID
 */
router.get('/scans/:id', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const scan = await prisma.securityScan.findUnique({
    where: { id },
    include: {
      triggeredBy: {
        select: { id: true, name: true, email: true }
      },
      vulnerabilities: {
        orderBy: [
          { severity: 'desc' },
          { discoveredAt: 'desc' }
        ]
      }
    }
  });

  if (!scan) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'SECURITY_SCAN_NOT_FOUND',
        message: 'Security scan not found'
      }
    });
  }

  res.json({
    success: true,
    data: { scan }
  });
}));

/**
 * PUT /api/v1/security/scans/:id/status
 * Update security scan status
 */
router.put('/scans/:id/status', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = z.object({
    status: z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'])
  }).parse(req.body);
  
  const scan = await prisma.securityScan.update({
    where: { id },
    data: {
      status,
      ...(status === 'COMPLETED' && { completedAt: new Date() }),
      ...(status === 'FAILED' && { completedAt: new Date() }),
      ...(status === 'CANCELLED' && { completedAt: new Date() })
    }
  });

  // Notify WebSocket clients
  notifySecurityAlert('info', {
    action: 'scan_status_updated',
    scan: {
      id: scan.id,
      name: scan.name,
      status: scan.status
    }
  });

  res.json({
    success: true,
    data: { scan },
    message: 'Security scan status updated successfully'
  });
}));

/**
 * POST /api/v1/security/scans/:id/vulnerabilities
 * Add vulnerabilities to a security scan
 */
router.post('/scans/:id/vulnerabilities', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const vulnerabilities = z.array(CreateVulnerabilitySchema).parse(req.body);
  
  // Create vulnerabilities
  const createdVulnerabilities = await Promise.all(
    vulnerabilities.map(vuln => 
      prisma.vulnerability.create({
        data: {
          ...vuln,
          scanId: id,
          status: 'OPEN'
        }
      })
    )
  );

  // Update scan summary
  const vulnCounts = createdVulnerabilities.reduce((acc, vuln) => {
    acc[vuln.severity.toLowerCase() + 'Count']++;
    acc.totalVulns++;
    return acc;
  }, {
    totalVulns: 0,
    criticalCount: 0,
    highCount: 0,
    mediumCount: 0,
    lowCount: 0
  });

  // Determine overall severity
  const overallSeverity = vulnCounts.criticalCount > 0 ? 'CRITICAL' :
                         vulnCounts.highCount > 0 ? 'HIGH' :
                         vulnCounts.mediumCount > 0 ? 'MEDIUM' : 'LOW';

  const updatedScan = await prisma.securityScan.update({
    where: { id },
    data: {
      ...vulnCounts,
      severity: overallSeverity
    }
  });

  // Notify WebSocket clients if critical or high severity vulnerabilities found
  if (overallSeverity === 'CRITICAL' || overallSeverity === 'HIGH') {
    notifySecurityAlert(overallSeverity.toLowerCase(), {
      action: 'vulnerabilities_detected',
      scan: {
        id: updatedScan.id,
        name: updatedScan.name,
        severity: overallSeverity,
        vulnerabilityCount: vulnCounts.totalVulns
      }
    });
  }

  res.status(201).json({
    success: true,
    data: { 
      vulnerabilities: createdVulnerabilities,
      scan: updatedScan
    },
    message: 'Vulnerabilities added successfully'
  });
}));

/**
 * GET /api/v1/security/vulnerabilities
 * List all vulnerabilities with pagination and filtering
 */
router.get('/vulnerabilities', catchAsync(async (req: Request, res: Response) => {
  const query = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    severity: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
    status: z.enum(['OPEN', 'FIXED', 'IGNORED', 'FALSE_POSITIVE']).optional(),
    scanId: z.string().uuid().optional(),
    search: z.string().optional()
  }).parse(req.query);

  const where: any = {};

  if (query.severity) {
    where.severity = query.severity;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.scanId) {
    where.scanId = query.scanId;
  }

  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: 'insensitive' } },
      { description: { contains: query.search, mode: 'insensitive' } },
      { cveId: { contains: query.search, mode: 'insensitive' } }
    ];
  }

  const [vulnerabilities, total] = await Promise.all([
    prisma.vulnerability.findMany({
      where,
      include: {
        scan: {
          select: { id: true, name: true, scanType: true }
        }
      },
      orderBy: [
        { severity: 'desc' },
        { discoveredAt: 'desc' }
      ],
      skip: (query.page - 1) * query.limit,
      take: query.limit
    }),
    prisma.vulnerability.count({ where })
  ]);

  res.json({
    success: true,
    data: vulnerabilities,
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
 * GET /api/v1/security/vulnerabilities/:id
 * Get a specific vulnerability by ID
 */
router.get('/vulnerabilities/:id', catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  const vulnerability = await prisma.vulnerability.findUnique({
    where: { id },
    include: {
      scan: {
        select: { id: true, name: true, scanType: true, targetIdentifier: true }
      }
    }
  });

  if (!vulnerability) {
    return res.status(404).json({
      success: false,
      error: {
        code: 'VULNERABILITY_NOT_FOUND',
        message: 'Vulnerability not found'
      }
    });
  }

  res.json({
    success: true,
    data: { vulnerability }
  });
}));

/**
 * PUT /api/v1/security/vulnerabilities/:id/status
 * Update vulnerability status
 */
router.put('/vulnerabilities/:id/status', authorize(['ADMIN', 'DEVELOPER']), catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = UpdateVulnerabilityStatusSchema.parse(req.body);
  
  const vulnerability = await prisma.vulnerability.update({
    where: { id },
    data: { status }
  });

  res.json({
    success: true,
    data: { vulnerability },
    message: 'Vulnerability status updated successfully'
  });
}));

/**
 * GET /api/v1/security/dashboard
 * Get security dashboard data
 */
router.get('/dashboard', catchAsync(async (req: Request, res: Response) => {
  const [
    totalScans,
    activeScans,
    totalVulnerabilities,
    openVulnerabilities,
    vulnerabilitiesBySeverity,
    recentScans,
    topVulnerabilities
  ] = await Promise.all([
    prisma.securityScan.count(),
    prisma.securityScan.count({ where: { status: 'RUNNING' } }),
    prisma.vulnerability.count(),
    prisma.vulnerability.count({ where: { status: 'OPEN' } }),
    prisma.vulnerability.groupBy({
      by: ['severity'],
      where: { status: 'OPEN' },
      _count: true
    }),
    prisma.securityScan.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        triggeredBy: {
          select: { name: true }
        }
      }
    }),
    prisma.vulnerability.findMany({
      take: 10,
      where: { status: 'OPEN' },
      orderBy: [
        { severity: 'desc' },
        { discoveredAt: 'desc' }
      ],
      include: {
        scan: {
          select: { name: true, scanType: true }
        }
      }
    })
  ]);

  const dashboard = {
    summary: {
      totalScans,
      activeScans,
      totalVulnerabilities,
      openVulnerabilities
    },
    vulnerabilitiesBySeverity: vulnerabilitiesBySeverity.reduce((acc, item) => {
      acc[item.severity.toLowerCase()] = item._count;
      return acc;
    }, {} as Record<string, number>),
    recentScans,
    topVulnerabilities
  };

  res.json({
    success: true,
    data: { dashboard }
  });
}));

/**
 * GET /api/v1/security/stats
 * Get security statistics
 */
router.get('/stats', catchAsync(async (req: Request, res: Response) => {
  const [
    scansByType,
    scansByStatus,
    vulnerabilitiesByStatus,
    trendsData
  ] = await Promise.all([
    prisma.securityScan.groupBy({
      by: ['scanType'],
      _count: true
    }),
    prisma.securityScan.groupBy({
      by: ['status'],
      _count: true
    }),
    prisma.vulnerability.groupBy({
      by: ['status'],
      _count: true
    }),
    // Get trend data for the last 30 days
    prisma.securityScan.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      },
      select: {
        createdAt: true,
        status: true,
        severity: true
      }
    })
  ]);

  const stats = {
    scansByType: scansByType.reduce((acc, item) => {
      acc[item.scanType] = item._count;
      return acc;
    }, {} as Record<string, number>),
    scansByStatus: scansByStatus.reduce((acc, item) => {
      acc[item.status] = item._count;
      return acc;
    }, {} as Record<string, number>),
    vulnerabilitiesByStatus: vulnerabilitiesByStatus.reduce((acc, item) => {
      acc[item.status] = item._count;
      return acc;
    }, {} as Record<string, number>),
    trends: trendsData
  };

  res.json({
    success: true,
    data: { stats }
  });
}));

export default router;