import { z } from 'zod';

// Vulnerability Severity Enum
export const VulnerabilitySeveritySchema = z.enum([
  'low',
  'medium',
  'high',
  'critical'
]);

export type VulnerabilitySeverity = z.infer<typeof VulnerabilitySeveritySchema>;

// Scan Type Enum
export const ScanTypeSchema = z.enum([
  'sast',      // Static Application Security Testing
  'dast',      // Dynamic Application Security Testing
  'container', // Container Image Scanning
  'iac',       // Infrastructure as Code Scanning
  'dependency', // Dependency Vulnerability Scanning
  'secret',    // Secret Detection
  'compliance' // Compliance Scanning
]);

export type ScanType = z.infer<typeof ScanTypeSchema>;

// Scan Status Enum
export const ScanStatusSchema = z.enum([
  'pending',
  'running',
  'completed',
  'failed',
  'cancelled'
]);

export type ScanStatus = z.infer<typeof ScanStatusSchema>;

// Vulnerability Schema
export const VulnerabilitySchema = z.object({
  id: z.string().uuid(),
  cveId: z.string().optional(),
  title: z.string().min(1),
  description: z.string(),
  severity: VulnerabilitySeveritySchema,
  score: z.number().min(0).max(10).optional(), // CVSS score
  category: z.string(),
  component: z.string().optional(),
  version: z.string().optional(),
  fixedVersion: z.string().optional(),
  location: z.object({
    file: z.string().optional(),
    line: z.number().int().positive().optional(),
    column: z.number().int().positive().optional()
  }).optional(),
  references: z.array(z.string().url()).default([]),
  remediation: z.object({
    description: z.string(),
    effort: z.enum(['low', 'medium', 'high']),
    priority: z.enum(['low', 'medium', 'high', 'critical'])
  }).optional(),
  status: z.enum(['open', 'fixed', 'ignored', 'false_positive']).default('open'),
  discoveredAt: z.date(),
  updatedAt: z.date()
});

export type Vulnerability = z.infer<typeof VulnerabilitySchema>;

// Scan Report Schema
export const ScanReportSchema = z.object({
  summary: z.object({
    totalVulnerabilities: z.number().int().nonnegative(),
    criticalCount: z.number().int().nonnegative(),
    highCount: z.number().int().nonnegative(),
    mediumCount: z.number().int().nonnegative(),
    lowCount: z.number().int().nonnegative(),
    fixedCount: z.number().int().nonnegative(),
    newCount: z.number().int().nonnegative()
  }),
  metrics: z.object({
    scanDuration: z.number().nonnegative(),
    filesScanned: z.number().int().nonnegative(),
    linesOfCode: z.number().int().nonnegative().optional(),
    coverage: z.number().min(0).max(100).optional()
  }),
  compliance: z.object({
    frameworks: z.array(z.string()).default([]),
    passed: z.number().int().nonnegative(),
    failed: z.number().int().nonnegative(),
    score: z.number().min(0).max(100).optional()
  }).optional(),
  artifacts: z.array(z.object({
    name: z.string(),
    url: z.string().url(),
    format: z.enum(['json', 'xml', 'html', 'pdf', 'sarif']),
    size: z.number().nonnegative()
  })).default([])
});

export type ScanReport = z.infer<typeof ScanReportSchema>;

// Main Security Scan Schema
export const SecurityScanSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  target: z.object({
    type: z.enum(['repository', 'container', 'infrastructure', 'application']),
    identifier: z.string().min(1),
    version: z.string().optional(),
    branch: z.string().optional()
  }),
  scanType: ScanTypeSchema,
  scanner: z.object({
    name: z.string(),
    version: z.string(),
    configuration: z.record(z.any()).optional()
  }),
  vulnerabilities: z.array(VulnerabilitySchema),
  severity: VulnerabilitySeveritySchema,
  status: ScanStatusSchema,
  report: ScanReportSchema.optional(),
  metadata: z.object({
    triggeredBy: z.string().uuid().optional(),
    pipelineId: z.string().uuid().optional(),
    environment: z.string().optional(),
    tags: z.array(z.string()).default([])
  }),
  startedAt: z.date(),
  completedAt: z.date().optional(),
  createdAt: z.date(),
  updatedAt: z.date()
});

export type SecurityScan = z.infer<typeof SecurityScanSchema>;

// Compliance Framework Schema
export const ComplianceFrameworkSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  version: z.string(),
  description: z.string(),
  controls: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
    severity: VulnerabilitySeveritySchema,
    automated: z.boolean().default(false)
  })),
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date()
});

export type ComplianceFramework = z.infer<typeof ComplianceFrameworkSchema>;