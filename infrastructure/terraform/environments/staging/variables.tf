# Staging Environment Variables
# Copy of dev variables with staging-specific defaults

# Project Configuration
variable "project_name" {
  description = "Name of the project"
  type        = string
  default     = "ethereum-devops-toolkit"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "staging"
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
  default     = "10.1.0.0/16"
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
  default     = false  # High availability for staging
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
  default = {}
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
  default     = 30
}

# Security Configuration
variable "kms_deletion_window" {
  description = "KMS key deletion window in days"
  type        = number
  default     = 10
}

# Logging Configuration
variable "log_retention_days" {
  description = "CloudWatch log retention in days"
  type        = number
  default     = 30
}

# State Management
variable "create_terraform_state_bucket" {
  description = "Whether to create S3 bucket for Terraform state"
  type        = bool
  default     = false
}

# DNS Configuration
variable "create_private_hosted_zone" {
  description = "Whether to create a private Route 53 hosted zone"
  type        = bool
  default     = true
}

# EKS Configuration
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
}