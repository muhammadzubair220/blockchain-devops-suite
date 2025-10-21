# Database Module Outputs

# RDS PostgreSQL Outputs
output "rds_instance_id" {
  description = "RDS instance ID"
  value       = aws_db_instance.main.id
}

output "rds_instance_arn" {
  description = "RDS instance ARN"
  value       = aws_db_instance.main.arn
}

output "rds_instance_endpoint" {
  description = "RDS instance endpoint"
  value       = aws_db_instance.main.endpoint
}

output "rds_instance_hosted_zone_id" {
  description = "RDS instance hosted zone ID"
  value       = aws_db_instance.main.hosted_zone_id
}

output "rds_instance_identifier" {
  description = "RDS instance identifier"
  value       = aws_db_instance.main.identifier
}

output "rds_instance_resource_id" {
  description = "RDS instance resource ID"
  value       = aws_db_instance.main.resource_id
}

output "rds_instance_status" {
  description = "RDS instance status"
  value       = aws_db_instance.main.status
}

output "rds_instance_name" {
  description = "RDS instance database name"
  value       = aws_db_instance.main.db_name
}

output "rds_instance_username" {
  description = "RDS instance root username"
  value       = aws_db_instance.main.username
  sensitive   = true
}

output "rds_instance_port" {
  description = "RDS instance port"
  value       = aws_db_instance.main.port
}

output "rds_instance_address" {
  description = "RDS instance hostname"
  value       = aws_db_instance.main.address
}

output "rds_security_group_id" {
  description = "ID of the RDS security group"
  value       = aws_security_group.rds.id
}

output "rds_credentials_secret_arn" {
  description = "ARN of the RDS credentials secret"
  value       = aws_secretsmanager_secret.rds_credentials.arn
}

output "rds_credentials_secret_name" {
  description = "Name of the RDS credentials secret"
  value       = aws_secretsmanager_secret.rds_credentials.name
}

# Amazon Timestream Outputs
output "timestream_database_name" {
  description = "Timestream database name"
  value       = aws_timestreamwrite_database.metrics.database_name
}

output "timestream_database_arn" {
  description = "Timestream database ARN"
  value       = aws_timestreamwrite_database.metrics.arn
}

output "timestream_network_metrics_table_name" {
  description = "Timestream network metrics table name"
  value       = aws_timestreamwrite_table.network_metrics.table_name
}

output "timestream_network_metrics_table_arn" {
  description = "Timestream network metrics table ARN"
  value       = aws_timestreamwrite_table.network_metrics.arn
}

output "timestream_application_metrics_table_name" {
  description = "Timestream application metrics table name"
  value       = aws_timestreamwrite_table.application_metrics.table_name
}

output "timestream_application_metrics_table_arn" {
  description = "Timestream application metrics table ARN"
  value       = aws_timestreamwrite_table.application_metrics.arn
}

output "timestream_infrastructure_metrics_table_name" {
  description = "Timestream infrastructure metrics table name"
  value       = aws_timestreamwrite_table.infrastructure_metrics.table_name
}

output "timestream_infrastructure_metrics_table_arn" {
  description = "Timestream infrastructure metrics table ARN"
  value       = aws_timestreamwrite_table.infrastructure_metrics.arn
}

# DocumentDB Outputs
output "docdb_cluster_id" {
  description = "DocumentDB cluster ID"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].id : null
}

output "docdb_cluster_arn" {
  description = "DocumentDB cluster ARN"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].arn : null
}

output "docdb_cluster_endpoint" {
  description = "DocumentDB cluster endpoint"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].endpoint : null
}

output "docdb_cluster_reader_endpoint" {
  description = "DocumentDB cluster reader endpoint"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].reader_endpoint : null
}

output "docdb_cluster_port" {
  description = "DocumentDB cluster port"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].port : null
}

output "docdb_cluster_master_username" {
  description = "DocumentDB cluster master username"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].master_username : null
  sensitive   = true
}

output "docdb_cluster_hosted_zone_id" {
  description = "DocumentDB cluster hosted zone ID"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].hosted_zone_id : null
}

output "docdb_cluster_resource_id" {
  description = "DocumentDB cluster resource ID"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].cluster_resource_id : null
}

output "docdb_cluster_members" {
  description = "List of DocumentDB instances that are a part of this cluster"
  value       = var.enable_documentdb ? aws_docdb_cluster.main[0].cluster_members : []
}

output "docdb_security_group_id" {
  description = "ID of the DocumentDB security group"
  value       = var.enable_documentdb ? aws_security_group.documentdb[0].id : null
}

output "docdb_credentials_secret_arn" {
  description = "ARN of the DocumentDB credentials secret"
  value       = var.enable_documentdb ? aws_secretsmanager_secret.docdb_credentials[0].arn : null
}

output "docdb_credentials_secret_name" {
  description = "Name of the DocumentDB credentials secret"
  value       = var.enable_documentdb ? aws_secretsmanager_secret.docdb_credentials[0].name : null
}

# Redis Outputs
output "redis_replication_group_id" {
  description = "Redis replication group ID"
  value       = var.enable_redis ? aws_elasticache_replication_group.redis[0].id : null
}

output "redis_replication_group_arn" {
  description = "Redis replication group ARN"
  value       = var.enable_redis ? aws_elasticache_replication_group.redis[0].arn : null
}

output "redis_primary_endpoint_address" {
  description = "Redis primary endpoint address"
  value       = var.enable_redis ? aws_elasticache_replication_group.redis[0].primary_endpoint_address : null
}

output "redis_reader_endpoint_address" {
  description = "Redis reader endpoint address"
  value       = var.enable_redis ? aws_elasticache_replication_group.redis[0].reader_endpoint_address : null
}

output "redis_port" {
  description = "Redis port"
  value       = var.enable_redis ? aws_elasticache_replication_group.redis[0].port : null
}

output "redis_security_group_id" {
  description = "ID of the Redis security group"
  value       = var.enable_redis ? aws_security_group.redis[0].id : null
}

output "redis_auth_token" {
  description = "Redis auth token"
  value       = var.enable_redis ? aws_elasticache_replication_group.redis[0].auth_token : null
  sensitive   = true
}

# Database Connection Information
output "database_connections" {
  description = "Database connection information"
  value = {
    postgresql = {
      endpoint = aws_db_instance.main.endpoint
      port     = aws_db_instance.main.port
      database = aws_db_instance.main.db_name
      username = aws_db_instance.main.username
      secret_arn = aws_secretsmanager_secret.rds_credentials.arn
    }
    timestream = {
      database_name = aws_timestreamwrite_database.metrics.database_name
      tables = {
        network_metrics       = aws_timestreamwrite_table.network_metrics.table_name
        application_metrics   = aws_timestreamwrite_table.application_metrics.table_name
        infrastructure_metrics = aws_timestreamwrite_table.infrastructure_metrics.table_name
      }
    }
    documentdb = var.enable_documentdb ? {
      endpoint = aws_docdb_cluster.main[0].endpoint
      port     = aws_docdb_cluster.main[0].port
      username = aws_docdb_cluster.main[0].master_username
      secret_arn = aws_secretsmanager_secret.docdb_credentials[0].arn
    } : null
    redis = var.enable_redis ? {
      endpoint = aws_elasticache_replication_group.redis[0].primary_endpoint_address
      port     = aws_elasticache_replication_group.redis[0].port
      auth_token_required = true
    } : null
  }
  sensitive = true
}