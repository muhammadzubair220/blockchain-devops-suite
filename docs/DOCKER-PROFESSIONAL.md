# 🐳 Professional Docker Setup - Ethereum DevOps Toolkit 2025

## 📋 Overview

This document outlines the professional Docker configuration for the Ethereum DevOps Toolkit, designed for production-ready deployments with security, performance, and maintainability in mind.

## 🏗️ Architecture

### Multi-Stage Build Strategy
- **Base Stage**: Node.js 20 Alpine Linux foundation
- **Dependencies Stage**: Optimized dependency installation
- **Builder Stage**: Application compilation and optimization
- **Runner Stage**: Minimal production runtime

### Security Features
- ✅ Non-root user execution (UID 1001)
- ✅ Read-only filesystem where possible
- ✅ Minimal attack surface with Alpine Linux
- ✅ Security scanning integration
- ✅ Dropped unnecessary capabilities

## 📦 Container Images

### API Container (`ethereum-devops-api`)
```dockerfile
# Optimized for Node.js backend services
FROM node:20-alpine
# Security: Non-root user
USER apiuser (UID 1001)
# Performance: Memory optimization
NODE_OPTIONS="--max-old-space-size=1024"
```

### Web Container (`ethereum-devops-web`)
```dockerfile
# Optimized for Next.js 15 applications
FROM node:20-alpine
# Security: Non-root user
USER nextjs (UID 1001)
# Performance: Memory optimization
NODE_OPTIONS="--max-old-space-size=2048"
```

## 🚀 Quick Start

### Development Environment
```bash
# Start development stack
npm run docker:up

# View logs
npm run docker:logs

# Stop environment
npm run docker:down
```

### Production Deployment
```bash
# Build production images
./scripts/build.sh

# Deploy with environment variables
cp .env.production.example .env.production
# Edit .env.production with your values
docker-compose up -d
```

## 🔧 Configuration

### Environment Variables

#### Required Production Variables
```bash
# Security
JWT_SECRET=your-super-secure-jwt-secret-key-minimum-32-characters
POSTGRES_PASSWORD=your-secure-postgres-password

# Application
CORS_ORIGIN=https://your-domain.com
NEXT_PUBLIC_API_URL=https://your-domain.com/api
```

#### Optional Configuration
```bash
# Performance
API_PORT=3001
WEB_PORT=3000
LOG_LEVEL=info

# Monitoring
PROMETHEUS_PORT=9090
GRAFANA_PORT=3002
```

### Resource Limits

#### Production Limits
```yaml
api:
  deploy:
    resources:
      limits:
        cpus: '1.0'
        memory: 1G
      reservations:
        cpus: '0.5'
        memory: 512M

web:
  deploy:
    resources:
      limits:
        cpus: '1.0'
        memory: 1G
      reservations:
        cpus: '0.5'
        memory: 512M
```

## 🔒 Security Best Practices

### Container Security
- **Non-root execution**: All containers run as non-root users
- **Minimal base images**: Alpine Linux for reduced attack surface
- **Security scanning**: Integrated Trivy scanning in build process
- **Read-only filesystem**: Where applicable for enhanced security

### Network Security
- **Internal networking**: Services communicate via Docker networks
- **Port exposure**: Only necessary ports exposed to host
- **TLS termination**: Nginx handles SSL/TLS encryption

### Secrets Management
```bash
# Use Docker secrets for sensitive data
echo "your-jwt-secret" | docker secret create jwt_secret -

# Or use environment files
docker-compose --env-file .env.production up -d
```

## 📊 Monitoring & Health Checks

### Health Check Configuration
```dockerfile
# API Health Check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Web Health Check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/ || exit 1
```

### Monitoring Stack
- **Prometheus**: Metrics collection and alerting
- **Grafana**: Visualization and dashboards
- **Container logs**: Centralized logging with Docker

## 🔄 CI/CD Integration

### Build Pipeline
```yaml
# GitHub Actions example
- name: Build Docker Images
  run: |
    ./scripts/build.sh ${{ github.sha }}
    
- name: Security Scan
  run: |
    trivy image ethereum-devops-api:${{ github.sha }}
    trivy image ethereum-devops-web:${{ github.sha }}
    
- name: Push to Registry
  run: |
    docker push ${{ secrets.REGISTRY }}/ethereum-devops-api:${{ github.sha }}
    docker push ${{ secrets.REGISTRY }}/ethereum-devops-web:${{ github.sha }}
```

### Deployment Pipeline
```yaml
- name: Deploy to Production
  run: |
    docker-compose pull
    docker-compose up -d
    docker-compose ps
```

## 🛠️ Development Workflow

### Local Development
```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up -d

# View real-time logs
docker-compose -f docker-compose.dev.yml logs -f api web

# Execute commands in containers
docker-compose -f docker-compose.dev.yml exec api npm run test
docker-compose -f docker-compose.dev.yml exec web npm run lint
```

### Hot Reloading
- **API**: Changes in `apps/api/src` trigger automatic restart
- **Web**: Changes in `apps/web/src` trigger hot module replacement
- **Shared**: Changes in `packages/shared/src` affect both services

## 📈 Performance Optimization

### Build Optimization
- **Multi-stage builds**: Minimize final image size
- **Layer caching**: Optimized Dockerfile layer ordering
- **Dependency caching**: Separate dependency installation stage
- **Build context**: Comprehensive .dockerignore file

### Runtime Optimization
- **Memory limits**: Appropriate Node.js heap size configuration
- **CPU limits**: Resource allocation based on service requirements
- **Alpine Linux**: Minimal base image for faster startup

### Network Optimization
- **Internal networking**: Services communicate via Docker networks
- **Connection pooling**: Database and Redis connection optimization
- **Compression**: Nginx gzip compression enabled

## 🐛 Troubleshooting

### Common Issues

#### Build Failures
```bash
# Clean build cache
docker builder prune -a

# Rebuild without cache
docker-compose build --no-cache

# Check build logs
docker-compose build --progress=plain
```

#### Runtime Issues
```bash
# Check container status
docker-compose ps

# View container logs
docker-compose logs api
docker-compose logs web

# Execute shell in container
docker-compose exec api sh
docker-compose exec web sh
```

#### Performance Issues
```bash
# Monitor resource usage
docker stats

# Check container health
docker-compose ps
docker inspect <container_name> | grep Health

# Analyze logs for errors
docker-compose logs --tail=100 api | grep ERROR
```

### Debug Commands
```bash
# Container inspection
docker inspect ethereum-devops-api

# Network inspection
docker network ls
docker network inspect ethereum-devops_default

# Volume inspection
docker volume ls
docker volume inspect ethereum-devops_postgres_data
```

## 📚 Best Practices

### Dockerfile Best Practices
1. **Use specific base image tags** (node:20-alpine vs node:latest)
2. **Minimize layers** by combining RUN commands
3. **Use .dockerignore** to exclude unnecessary files
4. **Run as non-root user** for security
5. **Use multi-stage builds** to reduce image size

### Docker Compose Best Practices
1. **Use environment variables** for configuration
2. **Define resource limits** for production
3. **Use health checks** for service monitoring
4. **Implement restart policies** for resilience
5. **Use named volumes** for data persistence

### Security Best Practices
1. **Scan images regularly** with security tools
2. **Keep base images updated** with latest patches
3. **Use secrets management** for sensitive data
4. **Implement network segmentation** with Docker networks
5. **Monitor container behavior** with logging and metrics

## 🔄 Maintenance

### Regular Tasks
- **Update base images** monthly for security patches
- **Review and update dependencies** quarterly
- **Backup persistent data** daily
- **Monitor resource usage** continuously
- **Review security scans** weekly

### Backup Strategy
```bash
# Database backup
docker-compose exec postgres pg_dump -U postgres ethereum_devops > backup.sql

# Volume backup
docker run --rm -v ethereum-devops_postgres_data:/data -v $(pwd):/backup alpine tar czf /backup/postgres_backup.tar.gz /data
```

## 📞 Support

For Docker-related issues:
- 📖 Check this documentation first
- 🐛 Review container logs: `docker-compose logs`
- 💬 Join community discussions
- 📧 Contact the development team

---

**Last Updated**: January 2025  
**Docker Version**: 24.0+  
**Docker Compose Version**: 2.20+

The Ethereum DevOps Toolkit Docker setup is production-ready and follows industry best practices for security, performance, and maintainability! 🚀