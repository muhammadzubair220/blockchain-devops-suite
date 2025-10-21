-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'DEVELOPER', 'VIEWER');

-- CreateEnum
CREATE TYPE "NetworkType" AS ENUM ('MAINNET', 'TESTNET', 'DEVNET', 'PRIVATE');

-- CreateEnum
CREATE TYPE "ConsensusType" AS ENUM ('POW', 'POS', 'POA');

-- CreateEnum
CREATE TYPE "NetworkStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'SYNCING', 'ERROR', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "NodeClient" AS ENUM ('GETH', 'BESU', 'NETHERMIND', 'ERIGON');

-- CreateEnum
CREATE TYPE "NodeStatus" AS ENUM ('RUNNING', 'STOPPED', 'ERROR', 'SYNCING');

-- CreateEnum
CREATE TYPE "PipelineStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCESS', 'FAILED', 'CANCELLED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "TriggerType" AS ENUM ('WEBHOOK', 'SCHEDULE', 'MANUAL', 'GIT_PUSH', 'GIT_PR', 'USER', 'API');

-- CreateEnum
CREATE TYPE "TargetType" AS ENUM ('REPOSITORY', 'CONTAINER', 'INFRASTRUCTURE', 'APPLICATION');

-- CreateEnum
CREATE TYPE "ScanType" AS ENUM ('SAST', 'DAST', 'CONTAINER', 'IAC', 'DEPENDENCY', 'SECRET', 'COMPLIANCE');

-- CreateEnum
CREATE TYPE "ScanStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "VulnerabilitySeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "VulnerabilityStatus" AS ENUM ('OPEN', 'FIXED', 'IGNORED', 'FALSE_POSITIVE');

-- CreateEnum
CREATE TYPE "RemediationEffort" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "DeploymentEnvironment" AS ENUM ('DEVELOPMENT', 'STAGING', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "DeploymentStatus" AS ENUM ('PENDING', 'DEPLOYING', 'DEPLOYED', 'FAILED', 'ROLLED_BACK');

-- CreateEnum
CREATE TYPE "HealthStatus" AS ENUM ('HEALTHY', 'UNHEALTHY', 'UNKNOWN');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'DEVELOPER',
    "avatar" TEXT,
    "web3Address" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'light',
    "notifications" BOOLEAN NOT NULL DEFAULT true,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ethereum_networks" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "networkType" "NetworkType" NOT NULL,
    "consensus" "ConsensusType" NOT NULL,
    "rpcEndpoint" TEXT NOT NULL,
    "wsEndpoint" TEXT,
    "explorerUrl" TEXT,
    "blockTime" DOUBLE PRECISION NOT NULL,
    "gasLimit" TEXT NOT NULL,
    "chainConfig" JSONB,
    "status" "NetworkStatus" NOT NULL DEFAULT 'INACTIVE',
    "blockHeight" BIGINT NOT NULL DEFAULT 0,
    "currentBlockTime" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gasPrice" TEXT NOT NULL DEFAULT '0',
    "difficulty" TEXT,
    "hashRate" TEXT,
    "validatorCount" INTEGER,
    "activeValidators" INTEGER,
    "peerCount" INTEGER NOT NULL DEFAULT 0,
    "syncProgress" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ethereum_networks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ethereum_nodes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "client" "NodeClient" NOT NULL,
    "version" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "status" "NodeStatus" NOT NULL DEFAULT 'STOPPED',
    "region" TEXT NOT NULL,
    "cpu" TEXT NOT NULL,
    "memory" TEXT NOT NULL,
    "storage" TEXT NOT NULL,
    "uptime" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "cpuUsage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "memoryUsage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "diskUsage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "networkIn" TEXT NOT NULL DEFAULT '0',
    "networkOut" TEXT NOT NULL DEFAULT '0',
    "networkId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ethereum_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_web3Address_key" ON "users"("web3Address");

-- CreateIndex
CREATE UNIQUE INDEX "ethereum_networks_name_key" ON "ethereum_networks"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ethereum_networks_chainId_key" ON "ethereum_networks"("chainId");

-- CreateIndex
CREATE INDEX "ethereum_networks_networkType_idx" ON "ethereum_networks"("networkType");

-- CreateIndex
CREATE INDEX "ethereum_networks_status_idx" ON "ethereum_networks"("status");

-- CreateIndex
CREATE INDEX "ethereum_nodes_networkId_idx" ON "ethereum_nodes"("networkId");

-- CreateIndex
CREATE INDEX "ethereum_nodes_status_idx" ON "ethereum_nodes"("status");

-- CreateIndex
CREATE INDEX "ethereum_nodes_client_idx" ON "ethereum_nodes"("client");

-- AddForeignKey
ALTER TABLE "ethereum_nodes" ADD CONSTRAINT "ethereum_nodes_networkId_fkey" FOREIGN KEY ("networkId") REFERENCES "ethereum_networks"("id") ON DELETE CASCADE ON UPDATE CASCADE;