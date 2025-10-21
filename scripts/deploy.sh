#!/bin/bash

# Deployment script for Ethereum DevOps Toolkit
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-development}
NAMESPACE="ethereum-devops"
HELM_RELEASE="ethereum-devops"

echo -e "${GREEN}🚀 Deploying Ethereum DevOps Toolkit${NC}"
echo -e "${YELLOW}Environment: ${ENVIRONMENT}${NC}"
echo -e "${YELLOW}Namespace: ${NAMESPACE}${NC}"

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}❌ kubectl is not installed or not in PATH${NC}"
    exit 1
fi

# Check if helm is available
if ! command -v helm &> /dev/null; then
    echo -e "${RED}❌ Helm is not installed or not in PATH${NC}"
    exit 1
fi

# Create namespace if it doesn't exist
echo -e "${YELLOW}📦 Creating namespace...${NC}"
kubectl create namespace ${NAMESPACE} --dry-run=client -o yaml | kubectl apply -f -

case $ENVIRONMENT in
    "development"|"dev")
        echo -e "${YELLOW}🔧 Deploying to development environment...${NC}"
        
        # Apply Kubernetes manifests directly for development
        kubectl apply -f k8s/namespace.yaml
        kubectl apply -f k8s/configmap.yaml
        kubectl apply -f k8s/secrets.yaml
        kubectl apply -f k8s/postgres.yaml
        kubectl apply -f k8s/redis.yaml
        
        # Wait for databases to be ready
        echo -e "${YELLOW}⏳ Waiting for databases to be ready...${NC}"
        kubectl wait --for=condition=ready pod -l app=postgres -n ${NAMESPACE} --timeout=300s
        kubectl wait --for=condition=ready pod -l app=redis -n ${NAMESPACE} --timeout=300s
        
        # Deploy applications
        kubectl apply -f k8s/api.yaml
        kubectl apply -f k8s/web.yaml
        kubectl apply -f k8s/ingress.yaml
        
        # Wait for deployments to be ready
        echo -e "${YELLOW}⏳ Waiting for applications to be ready...${NC}"
        kubectl wait --for=condition=available deployment/api -n ${NAMESPACE} --timeout=300s
        kubectl wait --for=condition=available deployment/web -n ${NAMESPACE} --timeout=300s
        ;;
        
    "staging"|"stage")
        echo -e "${YELLOW}🔧 Deploying to staging environment...${NC}"
        
        # Use Helm for staging deployment
        helm upgrade --install ${HELM_RELEASE} ./helm/ethereum-devops \
            --namespace ${NAMESPACE} \
            --values ./helm/ethereum-devops/values.yaml \
            --set env.NODE_ENV=staging \
            --set ingress.hosts[0].host=staging.ethereum-devops.example.com \
            --set replicaCount.api=2 \
            --set replicaCount.web=2 \
            --wait --timeout=600s
        ;;
        
    "production"|"prod")
        echo -e "${YELLOW}🔧 Deploying to production environment...${NC}"
        
        # Use Helm for production deployment with production values
        helm upgrade --install ${HELM_RELEASE} ./helm/ethereum-devops \
            --namespace ${NAMESPACE} \
            --values ./helm/ethereum-devops/values.yaml \
            --set env.NODE_ENV=production \
            --set ingress.hosts[0].host=ethereum-devops.example.com \
            --set replicaCount.api=3 \
            --set replicaCount.web=2 \
            --set autoscaling.api.enabled=true \
            --set autoscaling.web.enabled=true \
            --wait --timeout=600s
        ;;
        
    *)
        echo -e "${RED}❌ Unknown environment: ${ENVIRONMENT}${NC}"
        echo -e "${YELLOW}Available environments: development, staging, production${NC}"
        exit 1
        ;;
esac

# Get deployment status
echo -e "${YELLOW}📊 Deployment status:${NC}"
kubectl get pods -n ${NAMESPACE}
kubectl get services -n ${NAMESPACE}
kubectl get ingress -n ${NAMESPACE}

# Get application URLs
echo -e "${GREEN}✅ Deployment completed successfully!${NC}"
echo -e "${YELLOW}Application URLs:${NC}"

if [ "$ENVIRONMENT" = "development" ] || [ "$ENVIRONMENT" = "dev" ]; then
    echo -e "  - Web: http://localhost:3000"
    echo -e "  - API: http://localhost:3001"
    echo -e "  - Grafana: http://localhost:3001"
    echo -e "  - Prometheus: http://localhost:9090"
elif [ "$ENVIRONMENT" = "staging" ] || [ "$ENVIRONMENT" = "stage" ]; then
    echo -e "  - Web: https://staging.ethereum-devops.example.com"
    echo -e "  - API: https://staging.ethereum-devops.example.com/api"
else
    echo -e "  - Web: https://ethereum-devops.example.com"
    echo -e "  - API: https://ethereum-devops.example.com/api"
fi

echo -e "${YELLOW}💡 To check logs, run:${NC}"
echo -e "  kubectl logs -f deployment/api -n ${NAMESPACE}"
echo -e "  kubectl logs -f deployment/web -n ${NAMESPACE}"