# Docker & Containerization Guide

This guide covers containerization setup for the Ethereum DevOps Toolkit using Docker and Kubernetes.

## 🐳 Docker Setup

### Prerequisites

- Docker 24.0+ (latest stable)
- Docker Compose 2.20+
- Node.js 20+ LTS (for local development)
- kubectl 1.28+ (for Kubernetes deployment)

### Quick Start

1. **Start development environment:**
```bash
npm run docker:up
# or
./scripts/docker-dev.sh up
```

2. **Access services:**
- Web Dashboard: http://localhost:3000
- API Server: http://localhost:3001
- PostgreSQL: localhost:5432
- Redis: localhost:6379
- Grafana: http://localhost:3001
- Prometheus: http://localhost:9090

3. **Stop environment:**
```bash
npm run docker:down
# or
./scripts/docker-dev.sh down
```

## 📁 Container Structure

### Docker Images

- **ethereum-devops-toolkit:latest** - Combined image (default)
- **ethereum-devops-toolkit-api:latest** - API service only
- **ethereum-devops-toolkit-web:latest** - Web frontend only

### Multi-stage Builds

All Dockerfiles use multi-stage builds for optimization:

1. **Base stage** - Node.js runtime
2. **Dependencies stage** - Install dependencies
3. **Builder stage** - Build applications
4. **Production stage** - Minimal runtime image

## 🔧 Development Workflow

### Local Development with Docker

```bash
# Start development environment
npm run docker:dev up

# View logs
npm run docker:logs

# Open shell in API container
./scripts/docker-dev.sh shell api-dev

# Open shell in Web container
./scripts/docker-dev.sh shell web-dev

# Rebuild images
./scripts/docker-dev.sh build

# Clean up everything
./scripts/docker-dev.sh clean
```

### Hot Reloading

Development containers support hot reloading:
- API: Changes in `apps/api/src` trigger restart
- Web: Changes in `apps/web/src` trigger rebuild
- Shared: Changes in `packages/shared/src` affect both

## 🏗️ Building Images

### Build All Images

```bash
npm run docker:build
# or
./scripts/build.sh
```

### Build with Custom Tag

```bash
./scripts/build.sh v1.2.3
```

### Build for Registry

```bash
REGISTRY=your-registry.com ./scripts/build.sh v1.2.3
```

## 🚀 Production Deployment

### Docker Compose Production

```bash
# Start production stack
docker-compose up -d

# Scale services
docker-compose up -d --scale api=3 --scale web=2

# Update services
docker-compose pull
docker-compose up -d
```

### Environment Variables

Production containers require these environment variables:

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/db
REDIS_URL=redis://host:6379

# Security
JWT_SECRET=your-secure-jwt-secret

# API Configuration
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://your-domain.com

# Web Configuration
NEXT_PUBLIC_API_URL=https://your-domain.com/api
NEXT_PUBLIC_WS_URL=wss://your-domain.com/ws
```

## ☸️ Kubernetes Deployment

### Prerequisites

- Kubernetes 1.28+ (latest stable)
- kubectl 1.28+ configured
- Helm 3.13+ (recommended for production)

### Quick Deploy

```bash
# Deploy to development
npm run k8s:deploy:dev

# Deploy to staging
npm run k8s:deploy:staging

# Deploy to production
npm run k8s:deploy:prod
```

### Manual Kubernetes Deployment

```bash
# Create namespace
kubectl apply -f k8s/namespace.yaml

# Apply configurations
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml

# Deploy databases
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/redis.yaml

# Deploy applications
kubectl apply -f k8s/api.yaml
kubectl apply -f k8s/web.yaml

# Setup ingress
kubectl apply -f k8s/ingress.yaml
```

### Helm Deployment

```bash
# Add dependencies
helm dependency update ./helm/ethereum-devops

# Install
helm install ethereum-devops ./helm/ethereum-devops \
  --namespace ethereum-devops \
  --create-namespace

# Upgrade
helm upgrade ethereum-devops ./helm/ethereum-devops \
  --namespace ethereum-devops
```

## 📊 Monitoring

### Container Health Checks

All containers include health checks:

```bash
# Check container health
docker ps
docker inspect <container_id> | grep Health

# Kubernetes health checks
kubectl get pods -n ethereum-devops
kubectl describe pod <pod_name> -n ethereum-devops
```

### Metrics & Logging

- **Prometheus**: Metrics collection on port 9090
- **Grafana**: Dashboards on port 3001
- **Container logs**: `docker logs <container>` or `kubectl logs <pod>`

## 🔒 Security

### Container Security

- Non-root user (UID 1001)
- Read-only root filesystem
- Dropped capabilities
- Security context constraints

### Network Security

- Internal container network
- Nginx reverse proxy
- TLS termination
- Rate limiting

### Secrets Management

```bash
# Kubernetes secrets
kubectl create secret generic ethereum-devops-secrets \
  --from-literal=DATABASE_URL="postgresql://..." \
  --from-literal=JWT_SECRET="..." \
  -n ethereum-devops

# Docker secrets
echo "your-secret" | docker secret create jwt_secret -
```

## 🐛 Troubleshooting

### Common Issues

1. **Port conflicts:**
```bash
# Check port usage
netstat -tulpn | grep :3000
lsof -i :3000

# Use different ports
PORT=3002 docker-compose up
```

2. **Permission issues:**
```bash
# Fix file permissions
sudo chown -R $USER:$USER .
```

3. **Build failures:**
```bash
# Clean Docker cache
docker system prune -a
docker builder prune

# Rebuild without cache
docker-compose build --no-cache
```

4. **Database connection:**
```bash
# Check database logs
docker-compose logs postgres

# Test connection
docker-compose exec api npm run db:test
```

### Debug Commands

```bash
# Container inspection
docker inspect <container_name>

# Resource usage
docker stats

# Network inspection
docker network ls
docker network inspect ethereum-devops_default

# Volume inspection
docker volume ls
docker volume inspect <volume_name>
```

## 📈 Performance Optimization

### Resource Limits

```yaml
# docker-compose.yml
services:
  api:
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
        reservations:
          cpus: '0.2'
          memory: 256M
```

### Image Optimization

- Multi-stage builds reduce image size
- Alpine Linux base images
- .dockerignore excludes unnecessary files
- Layer caching optimization

### Scaling

```bash
# Docker Compose scaling
docker-compose up -d --scale api=3

# Kubernetes scaling
kubectl scale deployment api --replicas=5 -n ethereum-devops

# Auto-scaling (HPA)
kubectl autoscale deployment api --cpu-percent=70 --min=2 --max=10
```

## 🔄 CI/CD Integration

### GitHub Actions Example

```yaml
name: Build and Deploy
on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Build Docker images
        run: ./scripts/build.sh ${{ github.sha }}
      - name: Push to registry
        run: docker push your-registry.com/ethereum-devops-toolkit:${{ github.sha }}
      
  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to Kubernetes
        run: ./scripts/deploy.sh production
```

## 📚 Additional Resources

- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Helm Charts](https://helm.sh/docs/)
- [Container Security](https://kubernetes.io/docs/concepts/security/)