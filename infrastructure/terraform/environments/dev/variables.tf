# Development Environment Variables
# Multi-Account & Multi-Environment Configuration

# Project Configuration
variable "project_name" {
  description = "Name of the project"
  type        = string
  default     = "ethereum-devops-toolkit"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "dev"
}

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "us-west-1"
}

variable "assume_role_arn" {
  description = "ARN of the role to assume for cross-account access"
  type        = string
  default     = null
}

# VPC Configuration
variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "List of availability zones (leave empty for auto-discovery)"
  type        = list(string)
  default     = []
}

variable "max_availability_zones" {
  description = "Maximum number of availability zones to use"
  type        = number
  default     = 2
}

# NAT Gateway Configuration
variable "enable_nat_gateway" {
  description = "Should be true if you want to provision NAT Gateways"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Should be true if you want to provision a single shared NAT Gateway"
  type        = bool
  default     = true  # Cost optimization for dev environment
}

# Database Configuration
variable "create_database_subnets" {
  description = "Controls if database subnets should be created"
  type        = bool
  default     = true
}

variable "create_database_subnet_route_table" {
  description = "Controls if separate route table for database should be created"
  type        = bool
  default     = true
}

# VPC Endpoints Configuration
variable "enable_s3_endpoint" {
  description = "Should be true if you want to provision an S3 endpoint"
  type        = bool
  default     = true
}

variable "interface_endpoints" {
  description = "A map of interface endpoint service names to create"
  type = map(object({
    private_dns_enabled = bool
    policy              = string
  }))
  default = {
    "ecr.dkr" = {
      private_dns_enabled = true
      policy              = null
    }
    "ecr.api" = {
      private_dns_enabled = true
      policy              = null
    }
    "logs" = {
      private_dns_enabled = true
      policy              = null
    }
    "sts" = {
      private_dns_enabled = true
      policy              = null
    }
    "secretsmanager" = {
      private_dns_enabled = true
      policy              = null
    }
  }
}

# Flow Logs Configuration
variable "enable_flow_log" {
  description = "Whether or not to enable VPC Flow Logs"
  type        = bool
  default     = true
}

variable "flow_log_destination_type" {
  description = "Type of flow log destination"
  type        = string
  default     = "cloud-watch-logs"
}

variable "flow_log_retention_in_days" {
  description = "Specifies the number of days to retain log events"
  type        = number
  default     = 7  # Short retention for dev environment
}

# Security Configuration
variable "kms_deletion_window" {
  description = "KMS key deletion window in days"
  type        = number
  default     = 7  # Shorter window for dev environment
}

# Logging Configuration
variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 7  # Short retention for dev environment
}

# State Management
variable "create_terraform_state_bucket" {
  description = "Whether to create S3 bucket for Terraform state"
  type        = bool
  default     = false  # Usually managed separately
}

# DNS Configuration
variable "create_private_hosted_zone" {
  description = "Whether to create a private Route 53 hosted zone"
  type        = bool
  default     = true
}

# Tagging
variable "additional_tags" {
  description = "Additional tags to apply to all resources"
  type        = map(string)
  default = {
    Owner       = "DevOps Team"
    CostCenter  = "Engineering"
    Compliance  = "SOC2"
  }
}# EKS Con
figuration
variable "cluster_version" {
  description = "Kubernetes version to use for the EKS cluster"
  type        = string
  default     = "1.28"
}

variable "cluster_endpoint_private_access" {
  description = "Indicates whether or not the Amazon EKS private API server endpoint is enabled"
  type        = bool
  default     = true
}

variable "cluster_endpoint_public_access" {
  description = "Indicates whether or not the Amazon EKS public API server endpoint is enabled"
  type        = bool
  default     = true
}

variable "cluster_endpoint_public_access_cidrs" {
  description = "List of CIDR blocks which can access the Amazon EKS public API server endpoint"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "cluster_enabled_log_types" {
  description = "A list of the desired control plane logging to enable"
  type        = list(string)
  default     = ["api", "audit", "authenticator", "controllerManager", "scheduler"]
}

variable "node_groups" {
  description = "Map of EKS managed node group definitions to create"
  type = map(object({
    instance_types                 = list(string)
    ami_type                      = string
    capacity_type                 = string
    disk_size                     = number
    desired_size                  = number
    max_size                      = number
    min_size                      = number
    max_unavailable_percentage    = number
    launch_template_id            = string
    launch_template_version       = string
    key_name                      = string
    source_security_group_ids     = list(string)
    labels                        = map(string)
    taints = list(object({
      key    = string
      value  = string
      effect = string
    }))
    tags = map(string)
  }))
  default = {}
}

variable "cluster_addons" {
  description = "Map of cluster addon configurations to enable for the cluster"
  type = map(object({
    addon_version            = string
    resolve_conflicts        = string
    service_account_role_arn = string
  }))
  default = {}
}

variable "enable_irsa" {
  description = "Determines whether to create an OpenID Connect Provider for EKS to enable IRSA"
  type        = bool
  default     = true
}

variable "enable_aws_load_balancer_controller" {
  description = "Enable AWS Load Balancer Controller"
  type        = bool
  default     = true
}# Da
tabase Configuration
variable "rds_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.micro"
}

variable "rds_allocated_storage" {
  description = "RDS allocated storage in GB"
  type        = number
  default     = 20
}

variable "rds_max_allocated_storage" {
  description = "RDS maximum allocated storage in GB"
  type        = number
  default     = 100
}

variable "rds_backup_retention_period" {
  description = "RDS backup retention period in days"
  type        = number
  default     = 7
}

variable "rds_multi_az" {
  description = "Enable RDS Multi-AZ deployment"
  type        = bool
  default     = false
}

variable "rds_deletion_protection" {
  description = "Enable RDS deletion protection"
  type        = bool
  default     = false
}

variable "rds_monitoring_interval" {
  description = "RDS enhanced monitoring interval in seconds"
  type        = number
  default     = 0
}

variable "rds_performance_insights_enabled" {
  description = "Enable RDS Performance Insights"
  type        = bool
  default     = false
}

variable "timestream_memory_retention_hours" {
  description = "Timestream memory store retention period in hours"
  type        = number
  default     = 24
}

variable "timestream_magnetic_retention_days" {
  description = "Timestream magnetic store retention period in days"
  type        = number
  default     = 30
}

variable "enable_documentdb" {
  description = "Enable DocumentDB cluster"
  type        = bool
  default     = false  # Disabled for dev to save costs
}

variable "docdb_instance_class" {
  description = "DocumentDB instance class"
  type        = string
  default     = "db.t3.medium"
}

variable "docdb_instance_count" {
  description = "Number of DocumentDB instances"
  type        = number
  default     = 1
}

variable "docdb_backup_retention_period" {
  description = "DocumentDB backup retention period in days"
  type        = number
  default     = 7
}

variable "docdb_deletion_protection" {
  description = "Enable DocumentDB deletion protection"
  type        = bool
  default     = false
}

variable "docdb_performance_insights_enabled" {
  description = "Enable DocumentDB Performance Insights"
  type        = bool
  default     = false
}

variable "enable_redis" {
  description = "Enable Redis cluster"
  type        = bool
  default     = true
}

variable "redis_node_type" {
  description = "Redis node type"
  type        = string
  default     = "cache.t3.micro"
}

variable "redis_num_cache_nodes" {
  description = "Number of Redis cache nodes"
  type        = number
  default     = 1
}

variable "redis_snapshot_retention_limit" {
  description = "Redis snapshot retention limit in days"
  type        = number
  default     = 5
}