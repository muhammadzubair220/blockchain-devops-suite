# Staging Environment Configuration
# Multi-Account Setup for Ethereum DevOps Toolkit

terraform {
  required_version = ">= 1.0"
  
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    # Backend configuration will be provided via backend config file
    # terraform init -backend-config=backend-staging.hcl
  }
}

# AWS Provider Configuration
provider "aws" {
  region = var.aws_region
  
  # Assume role for cross-account access if needed
  dynamic "assume_role" {
    for_each = var.assume_role_arn != null ? [1] : []
    content {
      role_arn     = var.assume_role_arn
      session_name = "terraform-${var.environment}"
    }
  }

  default_tags {
    tags = local.common_tags
  }
}

# Data sources
data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

data "aws_availability_zones" "available" {
  state = "available"
  filter {
    name   = "opt-in-status"
    values = ["opt-in-not-required"]
  }
}

# Local values
locals {
  name_prefix = "${var.project_name}-${var.environment}"
  cluster_name = "${var.project_name}-${var.environment}-eks"
  
  # Use provided AZs or auto-discover
  availability_zones = length(var.availability_zones) > 0 ? var.availability_zones : slice(data.aws_availability_zones.available.names, 0, var.max_availability_zones)
  
  common_tags = merge(var.additional_tags, {
    Project     = var.project_name
    Environment = var.environment
    ManagedBy   = "terraform"
    Account     = data.aws_caller_identity.current.account_id
    Region      = data.aws_region.current.name
    CreatedBy   = "ethereum-devops-toolkit"
  })
}

# VPC Module
module "vpc" {
  source = "../../modules/vpc"

  name_prefix        = local.name_prefix
  cluster_name       = local.cluster_name
  aws_region         = var.aws_region
  vpc_cidr           = var.vpc_cidr
  availability_zones = local.availability_zones

  # NAT Gateway configuration
  enable_nat_gateway = var.enable_nat_gateway
  single_nat_gateway = var.single_nat_gateway

  # Database subnets
  create_database_subnets             = var.create_database_subnets
  create_database_subnet_route_table  = var.create_database_subnet_route_table

  # VPC Endpoints
  enable_s3_endpoint   = var.enable_s3_endpoint
  interface_endpoints  = var.interface_endpoints

  # Flow Logs
  enable_flow_log                = var.enable_flow_log
  flow_log_destination_type      = var.flow_log_destination_type
  flow_log_retention_in_days     = var.flow_log_retention_in_days

  common_tags = local.common_tags
}

# KMS Key for encryption
resource "aws_kms_key" "main" {
  description             = "KMS key for ${local.name_prefix}"
  deletion_window_in_days = var.kms_deletion_window
  enable_key_rotation     = true

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-kms-key"
  })
}

resource "aws_kms_alias" "main" {
  name          = "alias/${local.name_prefix}"
  target_key_id = aws_kms_key.main.key_id
}

# CloudWatch Log Groups
resource "aws_cloudwatch_log_group" "application" {
  name              = "/aws/${local.name_prefix}/application"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.main.arn

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-application-logs"
  })
}

resource "aws_cloudwatch_log_group" "eks" {
  name              = "/aws/eks/${local.cluster_name}/cluster"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.main.arn

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-eks-logs"
  })
}

# Parameter Store for configuration
resource "aws_ssm_parameter" "vpc_id" {
  name  = "/${var.project_name}/${var.environment}/vpc/id"
  type  = "String"
  value = module.vpc.vpc_id

  tags = local.common_tags
}

resource "aws_ssm_parameter" "private_subnet_ids" {
  name  = "/${var.project_name}/${var.environment}/vpc/private_subnet_ids"
  type  = "StringList"
  value = join(",", module.vpc.private_subnets)

  tags = local.common_tags
}

resource "aws_ssm_parameter" "public_subnet_ids" {
  name  = "/${var.project_name}/${var.environment}/vpc/public_subnet_ids"
  type  = "StringList"
  value = join(",", module.vpc.public_subnets)

  tags = local.common_tags
}

# Route 53 Private Hosted Zone
resource "aws_route53_zone" "private" {
  count = var.create_private_hosted_zone ? 1 : 0
  
  name = "${var.environment}.${var.project_name}.local"

  vpc {
    vpc_id = module.vpc.vpc_id
  }

  tags = merge(local.common_tags, {
    Name = "${local.name_prefix}-private-zone"
  })
}

# EKS Cluster Module
module "eks" {
  source = "../../modules/eks"

  cluster_name       = local.cluster_name
  cluster_version    = var.cluster_version
  aws_region         = var.aws_region
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnets
  public_subnet_ids  = module.vpc.public_subnets
  kms_key_arn        = aws_kms_key.main.arn

  # Cluster endpoint configuration
  cluster_endpoint_private_access      = var.cluster_endpoint_private_access
  cluster_endpoint_public_access       = var.cluster_endpoint_public_access
  cluster_endpoint_public_access_cidrs = var.cluster_endpoint_public_access_cidrs

  # Logging configuration
  cluster_enabled_log_types                = var.cluster_enabled_log_types
  cloudwatch_log_group_retention_in_days   = var.log_retention_days

  # Node groups
  node_groups = var.node_groups

  # EKS Addons
  cluster_addons = var.cluster_addons

  # IRSA
  enable_irsa = var.enable_irsa

  # AWS Load Balancer Controller
  enable_aws_load_balancer_controller = var.enable_aws_load_balancer_controller

  common_tags = local.common_tags

  depends_on = [module.vpc]
}