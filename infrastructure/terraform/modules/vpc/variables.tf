# VPC Module Variables - Multi-Account & Multi-Environment Support

variable "name_prefix" {
  description = "Name prefix for all resources"
  type        = string
}

variable "cluster_name" {
  description = "Name of the EKS cluster"
  type        = string
}

variable "aws_region" {
  description = "AWS region"
  type        = string
}

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "availability_zones" {
  description = "List of availability zones"
  type        = list(string)
}

variable "subnet_bits" {
  description = "Number of bits to extend the VPC CIDR for subnets"
  type        = number
  default     = 8
}

variable "private_subnet_offset" {
  description = "Offset for private subnet CIDR calculation"
  type        = number
  default     = 10
}

variable "database_subnet_offset" {
  description = "Offset for database subnet CIDR calculation"
  type        = number
  default     = 20
}

variable "map_public_ip_on_launch" {
  description = "Should be false if you do not want to auto-assign public IP on launch"
  type        = bool
  default     = true
}

variable "enable_nat_gateway" {
  description = "Should be true if you want to provision NAT Gateways for each of your private networks"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "Should be true if you want to provision a single shared NAT Gateway across all of your private networks"
  type        = bool
  default     = false
}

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

variable "enable_s3_endpoint" {
  description = "Should be true if you want to provision an S3 endpoint to the VPC"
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

variable "enable_flow_log" {
  description = "Whether or not to enable VPC Flow Logs"
  type        = bool
  default     = true
}

variable "flow_log_destination_type" {
  description = "Type of flow log destination. Can be s3 or cloud-watch-logs"
  type        = string
  default     = "cloud-watch-logs"
  validation {
    condition     = contains(["s3", "cloud-watch-logs"], var.flow_log_destination_type)
    error_message = "Flow log destination type must be s3 or cloud-watch-logs."
  }
}

variable "flow_log_destination_arn" {
  description = "The ARN of the CloudWatch log group or S3 bucket where VPC Flow Logs will be pushed"
  type        = string
  default     = null
}

variable "flow_log_traffic_type" {
  description = "The type of traffic to capture. Valid values: ACCEPT, REJECT, ALL"
  type        = string
  default     = "ALL"
}

variable "flow_log_retention_in_days" {
  description = "Specifies the number of days you want to retain log events in the specified log group for VPC flow logs"
  type        = number
  default     = 7
}

variable "flow_log_kms_key_id" {
  description = "The ARN of the KMS Key to use when encrypting log data for VPC flow logs"
  type        = string
  default     = null
}

variable "common_tags" {
  description = "A map of tags to assign to all resources"
  type        = map(string)
  default     = {}
}