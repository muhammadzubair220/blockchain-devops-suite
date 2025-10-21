# Database Module - Multi-Account & Multi-Environment Support
# This module creates managed databases for the Ethereum DevOps Toolkit

terraform {
  required_version = ">= 1.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

# Data sources
data "aws_caller_identity" "current" {}

# Random password for RDS
resource "random_password" "rds_password" {
  length  = 32
  special = true
}

# RDS Subnet Group (using database subnets from VPC module)
resource "aws_db_subnet_group" "main" {
  name       = "${var.name_prefix}-db-subnet-group"
  subnet_ids = var.database_subnet_ids

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-db-subnet-group"
  })
}

# Security Group for RDS
resource "aws_security_group" "rds" {
  name_prefix = "${var.name_prefix}-rds-"
  vpc_id      = var.vpc_id

  # Allow PostgreSQL access from EKS nodes
  ingress {
    description     = "PostgreSQL from EKS nodes"
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = var.allowed_security_group_ids
  }

  # Allow PostgreSQL access from private subnets
  ingress {
    description = "PostgreSQL from private subnets"
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = var.private_subnet_cidrs
  }

  egress {
    description = "All outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-rds-sg"
  })

  lifecycle {
    create_before_destroy = true
  }
}

# RDS Parameter Group
resource "aws_db_parameter_group" "main" {
  family = "postgres15"
  name   = "${var.name_prefix}-postgres-params"

  # Performance and connection parameters
  parameter {
    name  = "shared_preload_libraries"
    value = "pg_stat_statements"
  }

  parameter {
    name  = "log_statement"
    value = "all"
  }

  parameter {
    name  = "log_min_duration_statement"
    value = "1000"  # Log queries taking more than 1 second
  }

  parameter {
    name  = "max_connections"
    value = var.rds_max_connections
  }

  tags = var.common_tags

  lifecycle {
    create_before_destroy = true
  }
}

# RDS Instance
resource "aws_db_instance" "main" {
  identifier = "${var.name_prefix}-postgres"

  # Engine configuration
  engine         = "postgres"
  engine_version = var.rds_engine_version
  instance_class = var.rds_instance_class

  # Storage configuration
  allocated_storage     = var.rds_allocated_storage
  max_allocated_storage = var.rds_max_allocated_storage
  storage_type          = "gp3"
  storage_encrypted     = true
  kms_key_id           = var.kms_key_arn

  # Database configuration
  db_name  = var.rds_database_name
  username = var.rds_username
  password = random_password.rds_password.result

  # Network configuration
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]
  publicly_accessible    = false

  # Parameter and option groups
  parameter_group_name = aws_db_parameter_group.main.name

  # Backup configuration
  backup_retention_period = var.rds_backup_retention_period
  backup_window          = var.rds_backup_window
  maintenance_window     = var.rds_maintenance_window
  copy_tags_to_snapshot  = true
  delete_automated_backups = false

  # Monitoring and logging
  monitoring_interval = var.rds_monitoring_interval
  monitoring_role_arn = var.rds_monitoring_interval > 0 ? aws_iam_role.rds_enhanced_monitoring[0].arn : null
  
  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]

  # High availability
  multi_az = var.rds_multi_az

  # Deletion protection
  deletion_protection = var.rds_deletion_protection
  skip_final_snapshot = var.environment == "dev" ? true : false
  final_snapshot_identifier = var.environment == "dev" ? null : "${var.name_prefix}-final-snapshot-${formatdate("YYYY-MM-DD-hhmm", timestamp())}"

  # Performance Insights
  performance_insights_enabled = var.rds_performance_insights_enabled
  performance_insights_kms_key_id = var.rds_performance_insights_enabled ? var.kms_key_arn : null
  performance_insights_retention_period = var.rds_performance_insights_enabled ? 7 : null

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-postgres"
  })

  depends_on = [aws_db_parameter_group.main]
}

# Enhanced Monitoring IAM Role
resource "aws_iam_role" "rds_enhanced_monitoring" {
  count = var.rds_monitoring_interval > 0 ? 1 : 0

  name = "${var.name_prefix}-rds-enhanced-monitoring"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "monitoring.rds.amazonaws.com"
        }
      }
    ]
  })

  tags = var.common_tags
}

resource "aws_iam_role_policy_attachment" "rds_enhanced_monitoring" {
  count = var.rds_monitoring_interval > 0 ? 1 : 0

  role       = aws_iam_role.rds_enhanced_monitoring[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole"
}

# Store RDS credentials in Secrets Manager
resource "aws_secretsmanager_secret" "rds_credentials" {
  name        = "${var.name_prefix}/rds/credentials"
  description = "RDS credentials for ${var.name_prefix}"
  kms_key_id  = var.kms_key_arn

  tags = var.common_tags
}

resource "aws_secretsmanager_secret_version" "rds_credentials" {
  secret_id = aws_secretsmanager_secret.rds_credentials.id
  secret_string = jsonencode({
    username = aws_db_instance.main.username
    password = random_password.rds_password.result
    endpoint = aws_db_instance.main.endpoint
    port     = aws_db_instance.main.port
    dbname   = aws_db_instance.main.db_name
  })
}

# Amazon Timestream Database for metrics
resource "aws_timestreamwrite_database" "metrics" {
  database_name = "${var.name_prefix}-metrics"
  kms_key_id    = var.kms_key_arn

  tags = var.common_tags
}

# Timestream table for network metrics
resource "aws_timestreamwrite_table" "network_metrics" {
  database_name = aws_timestreamwrite_database.metrics.database_name
  table_name    = "network-metrics"

  retention_properties {
    memory_store_retention_period_in_hours  = var.timestream_memory_retention_hours
    magnetic_store_retention_period_in_days = var.timestream_magnetic_retention_days
  }

  tags = var.common_tags
}

# Timestream table for application metrics
resource "aws_timestreamwrite_table" "application_metrics" {
  database_name = aws_timestreamwrite_database.metrics.database_name
  table_name    = "application-metrics"

  retention_properties {
    memory_store_retention_period_in_hours  = var.timestream_memory_retention_hours
    magnetic_store_retention_period_in_days = var.timestream_magnetic_retention_days
  }

  tags = var.common_tags
}

# Timestream table for infrastructure metrics
resource "aws_timestreamwrite_table" "infrastructure_metrics" {
  database_name = aws_timestreamwrite_database.metrics.database_name
  table_name    = "infrastructure-metrics"

  retention_properties {
    memory_store_retention_period_in_hours  = var.timestream_memory_retention_hours
    magnetic_store_retention_period_in_days = var.timestream_magnetic_retention_days
  }

  tags = var.common_tags
}

# DocumentDB Subnet Group
resource "aws_docdb_subnet_group" "main" {
  count = var.enable_documentdb ? 1 : 0

  name       = "${var.name_prefix}-docdb-subnet-group"
  subnet_ids = var.database_subnet_ids

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-docdb-subnet-group"
  })
}

# Security Group for DocumentDB
resource "aws_security_group" "documentdb" {
  count = var.enable_documentdb ? 1 : 0

  name_prefix = "${var.name_prefix}-docdb-"
  vpc_id      = var.vpc_id

  # Allow MongoDB access from EKS nodes
  ingress {
    description     = "MongoDB from EKS nodes"
    from_port       = 27017
    to_port         = 27017
    protocol        = "tcp"
    security_groups = var.allowed_security_group_ids
  }

  # Allow MongoDB access from private subnets
  ingress {
    description = "MongoDB from private subnets"
    from_port   = 27017
    to_port     = 27017
    protocol    = "tcp"
    cidr_blocks = var.private_subnet_cidrs
  }

  egress {
    description = "All outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-docdb-sg"
  })

  lifecycle {
    create_before_destroy = true
  }
}

# Random password for DocumentDB
resource "random_password" "docdb_password" {
  count = var.enable_documentdb ? 1 : 0

  length  = 32
  special = false  # DocumentDB doesn't support all special characters
}

# DocumentDB Cluster Parameter Group
resource "aws_docdb_cluster_parameter_group" "main" {
  count = var.enable_documentdb ? 1 : 0

  family = "docdb5.0"
  name   = "${var.name_prefix}-docdb-params"

  parameter {
    name  = "tls"
    value = "enabled"
  }

  tags = var.common_tags
}

# DocumentDB Cluster
resource "aws_docdb_cluster" "main" {
  count = var.enable_documentdb ? 1 : 0

  cluster_identifier = "${var.name_prefix}-docdb"

  # Engine configuration
  engine         = "docdb"
  engine_version = var.docdb_engine_version

  # Authentication
  master_username = var.docdb_username
  master_password = random_password.docdb_password[0].result

  # Network configuration
  db_subnet_group_name   = aws_docdb_subnet_group.main[0].name
  vpc_security_group_ids = [aws_security_group.documentdb[0].id]

  # Parameter group
  db_cluster_parameter_group_name = aws_docdb_cluster_parameter_group.main[0].name

  # Backup configuration
  backup_retention_period = var.docdb_backup_retention_period
  preferred_backup_window = var.docdb_backup_window
  preferred_maintenance_window = var.docdb_maintenance_window

  # Encryption
  storage_encrypted = true
  kms_key_id       = var.kms_key_arn

  # Deletion protection
  deletion_protection = var.docdb_deletion_protection
  skip_final_snapshot = var.environment == "dev" ? true : false
  final_snapshot_identifier = var.environment == "dev" ? null : "${var.name_prefix}-docdb-final-snapshot-${formatdate("YYYY-MM-DD-hhmm", timestamp())}"

  # Logging
  enabled_cloudwatch_logs_exports = ["audit", "profiler"]

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-docdb"
  })
}

# DocumentDB Cluster Instances
resource "aws_docdb_cluster_instance" "main" {
  count = var.enable_documentdb ? var.docdb_instance_count : 0

  identifier         = "${var.name_prefix}-docdb-${count.index + 1}"
  cluster_identifier = aws_docdb_cluster.main[0].id
  instance_class     = var.docdb_instance_class

  # Performance Insights
  performance_insights_enabled = var.docdb_performance_insights_enabled
  performance_insights_kms_key_id = var.docdb_performance_insights_enabled ? var.kms_key_arn : null

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-docdb-${count.index + 1}"
  })
}

# Store DocumentDB credentials in Secrets Manager
resource "aws_secretsmanager_secret" "docdb_credentials" {
  count = var.enable_documentdb ? 1 : 0

  name        = "${var.name_prefix}/docdb/credentials"
  description = "DocumentDB credentials for ${var.name_prefix}"
  kms_key_id  = var.kms_key_arn

  tags = var.common_tags
}

resource "aws_secretsmanager_secret_version" "docdb_credentials" {
  count = var.enable_documentdb ? 1 : 0

  secret_id = aws_secretsmanager_secret.docdb_credentials[0].id
  secret_string = jsonencode({
    username = aws_docdb_cluster.main[0].master_username
    password = random_password.docdb_password[0].result
    endpoint = aws_docdb_cluster.main[0].endpoint
    port     = aws_docdb_cluster.main[0].port
  })
}

# ElastiCache Subnet Group
resource "aws_elasticache_subnet_group" "main" {
  count = var.enable_redis ? 1 : 0

  name       = "${var.name_prefix}-redis-subnet-group"
  subnet_ids = var.database_subnet_ids

  tags = var.common_tags
}

# Security Group for Redis
resource "aws_security_group" "redis" {
  count = var.enable_redis ? 1 : 0

  name_prefix = "${var.name_prefix}-redis-"
  vpc_id      = var.vpc_id

  # Allow Redis access from EKS nodes
  ingress {
    description     = "Redis from EKS nodes"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = var.allowed_security_group_ids
  }

  # Allow Redis access from private subnets
  ingress {
    description = "Redis from private subnets"
    from_port   = 6379
    to_port     = 6379
    protocol    = "tcp"
    cidr_blocks = var.private_subnet_cidrs
  }

  egress {
    description = "All outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-redis-sg"
  })

  lifecycle {
    create_before_destroy = true
  }
}

# ElastiCache Parameter Group
resource "aws_elasticache_parameter_group" "redis" {
  count = var.enable_redis ? 1 : 0

  family = "redis7"
  name   = "${var.name_prefix}-redis-params"

  parameter {
    name  = "maxmemory-policy"
    value = "allkeys-lru"
  }

  tags = var.common_tags
}

# ElastiCache Replication Group (Redis)
resource "aws_elasticache_replication_group" "redis" {
  count = var.enable_redis ? 1 : 0

  replication_group_id       = "${var.name_prefix}-redis"
  description                = "Redis cluster for ${var.name_prefix}"

  # Engine configuration
  engine               = "redis"
  engine_version       = var.redis_engine_version
  node_type           = var.redis_node_type
  port                = 6379

  # Cluster configuration
  num_cache_clusters = var.redis_num_cache_nodes
  parameter_group_name = aws_elasticache_parameter_group.redis[0].name

  # Network configuration
  subnet_group_name  = aws_elasticache_subnet_group.main[0].name
  security_group_ids = [aws_security_group.redis[0].id]

  # Encryption
  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  kms_key_id                = var.kms_key_arn

  # Auth token for encryption in transit
  auth_token = var.redis_auth_token

  # Backup configuration
  snapshot_retention_limit = var.redis_snapshot_retention_limit
  snapshot_window         = var.redis_snapshot_window
  maintenance_window      = var.redis_maintenance_window

  # Logging
  log_delivery_configuration {
    destination      = aws_cloudwatch_log_group.redis_slow[0].name
    destination_type = "cloudwatch-logs"
    log_format       = "text"
    log_type         = "slow-log"
  }

  tags = merge(var.common_tags, {
    Name = "${var.name_prefix}-redis"
  })
}

# CloudWatch Log Group for Redis slow logs
resource "aws_cloudwatch_log_group" "redis_slow" {
  count = var.enable_redis ? 1 : 0

  name              = "/aws/elasticache/${var.name_prefix}/redis/slow-log"
  retention_in_days = var.log_retention_days
  kms_key_id        = var.kms_key_arn

  tags = var.common_tags
}