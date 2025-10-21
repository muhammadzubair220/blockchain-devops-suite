# Development Environment Configuration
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
    # terraform init -backend-config=backend-dev.hcl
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

# S3 Bucket for Terraform State (if managing state bucket)
resource "aws_s3_bucket" "terraform_state" {
  count = var.create_terraform_state_bucket ? 1 : 0
  
  bucket = "${local.name_prefix}-terraform-state-${random_id.bucket_suffix.hex}"

  tags = merge(local.common_tags, {
    Name        = "${local.name_prefix}-terraform-state"
    Purpose     = "terraform-state"
    Environment = var.environment
  })
}

resource "aws_s3_bucket_versioning" "terraform_state" {
  count = var.create_terraform_state_bucket ? 1 : 0
  
  bucket = aws_s3_bucket.terraform_state[0].id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "terraform_state" {
  count = var.create_terraform_state_bucket ? 1 : 0
  
  bucket = aws_s3_bucket.terraform_state[0].id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.main.arn
      sse_algorithm     = "aws:kms"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "terraform_state" {
  count = var.create_terraform_state_bucket ? 1 : 0
  
  bucket = aws_s3_bucket.terraform_state[0].id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "random_id" "bucket_suffix" {
  byte_length = 4
}

# DynamoDB table for Terraform state locking
resource "aws_dynamodb_table" "terraform_state_lock" {
  count = var.create_terraform_state_bucket ? 1 : 0
  
  name           = "${local.name_prefix}-terraform-state-lock"
  billing_mode   = "PAY_PER_REQUEST"
  hash_key       = "LockID"

  attribute {
    name = "LockID"
    type = "S"
  }

  server_side_encryption {
    enabled     = true
    kms_key_arn = aws_kms_key.main.arn
  }

  point_in_time_recovery {
    enabled = true
  }

  tags = merge(local.common_tags, {
    Name    = "${local.name_prefix}-terraform-state-lock"
    Purpose = "terraform-state-lock"
  })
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

# Databases Module
module "databases" {
  source = "../../modules/databases"

  name_prefix               = local.name_prefix
  environment              = var.environment
  vpc_id                   = module.vpc.vpc_id
  database_subnet_ids      = module.vpc.database_subnets
  private_subnet_cidrs     = module.vpc.private_subnets_cidr_blocks
  allowed_security_group_ids = [module.eks.node_security_group_id]
  kms_key_arn              = aws_kms_key.main.arn
  log_retention_days       = var.log_retention_days

  # RDS Configuration
  rds_instance_class              = var.rds_instance_class
  rds_allocated_storage           = var.rds_allocated_storage
  rds_max_allocated_storage       = var.rds_max_allocated_storage
  rds_backup_retention_period     = var.rds_backup_retention_period
  rds_multi_az                    = var.rds_multi_az
  rds_deletion_protection         = var.rds_deletion_protection
  rds_monitoring_interval         = var.rds_monitoring_interval
  rds_performance_insights_enabled = var.rds_performance_insights_enabled

  # Timestream Configuration
  timestream_memory_retention_hours    = var.timestream_memory_retention_hours
  timestream_magnetic_retention_days   = var.timestream_magnetic_retention_days

  # DocumentDB Configuration
  enable_documentdb                    = var.enable_documentdb
  docdb_instance_class                 = var.docdb_instance_class
  docdb_instance_count                 = var.docdb_instance_count
  docdb_backup_retention_period        = var.docdb_backup_retention_period
  docdb_deletion_protection            = var.docdb_deletion_protection
  docdb_performance_insights_enabled   = var.docdb_performance_insights_enabled

  # Redis Configuration
  enable_redis                         = var.enable_redis
  redis_node_type                      = var.redis_node_type
  redis_num_cache_nodes                = var.redis_num_cache_nodes
  redis_snapshot_retention_limit       = var.redis_snapshot_retention_limit

  common_tags = local.common_tags

  depends_on = [module.vpc, module.eks]
}