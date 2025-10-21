#!/bin/bash

# Kubernetes manifest validation script
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}☸️  Validating Kubernetes Manifests${NC}"

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo -e "${RED}❌ kubectl is not installed or not in PATH${NC}"
    exit 1
fi

# Validate all YAML files in k8s directory
echo -e "${YELLOW}📋 Validating YAML syntax...${NC}"
for file in k8s/*.yaml; do
    if [ -f "$file" ]; then
        echo -e "${YELLOW}Validating $(basename "$file")...${NC}"
        if kubectl apply --dry-run=client -f "$file" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $(basename "$file") is valid${NC}"
        else
            echo -e "${RED}❌ $(basename "$file") has validation errors:${NC}"
            kubectl apply --dry-run=client -f "$file"
            exit 1
        fi
    fi
done

# Validate Helm chart if available
if command -v helm &> /dev/null && [ -d "helm/ethereum-devops" ]; then
    echo -e "${YELLOW}📦 Validating Helm chart...${NC}"
    if helm lint helm/ethereum-devops; then
        echo -e "${GREEN}✅ Helm chart is valid${NC}"
    else
        echo -e "${RED}❌ Helm chart has validation errors${NC}"
        exit 1
    fi
    
    # Test Helm template rendering
    echo -e "${YELLOW}🔧 Testing Helm template rendering...${NC}"
    if helm template test-release helm/ethereum-devops > /dev/null; then
        echo -e "${GREEN}✅ Helm templates render correctly${NC}"
    else
        echo -e "${RED}❌ Helm template rendering failed${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}⚠️  Helm not available or chart not found, skipping Helm validation${NC}"
fi

# Check for common Kubernetes best practices
echo -e "${YELLOW}🔍 Checking Kubernetes best practices...${NC}"

# Check for resource limits
if grep -r "resources:" k8s/ > /dev/null; then
    echo -e "${GREEN}✅ Resource limits are defined${NC}"
else
    echo -e "${YELLOW}⚠️  Consider adding resource limits to deployments${NC}"
fi

# Check for health checks
if grep -r "livenessProbe:\|readinessProbe:" k8s/ > /dev/null; then
    echo -e "${GREEN}✅ Health checks are defined${NC}"
else
    echo -e "${YELLOW}⚠️  Consider adding health checks to deployments${NC}"
fi

# Check for security contexts
if grep -r "securityContext:" k8s/ > /dev/null; then
    echo -e "${GREEN}✅ Security contexts are defined${NC}"
else
    echo -e "${YELLOW}⚠️  Consider adding security contexts for better security${NC}"
fi

# Check for secrets (should not contain actual secrets)
echo -e "${YELLOW}🔒 Checking for hardcoded secrets...${NC}"
if grep -r "password\|secret\|key" k8s/ | grep -v "secretKeyRef\|name.*secret" | grep -v "#"; then
    echo -e "${RED}❌ Potential hardcoded secrets found. Please use Kubernetes secrets instead.${NC}"
    exit 1
else
    echo -e "${GREEN}✅ No hardcoded secrets detected${NC}"
fi

# Validate Docker images exist (basic check)
echo -e "${YELLOW}🐳 Checking Docker image references...${NC}"
images=$(grep -r "image:" k8s/ | grep -v "#" | awk '{print $2}' | sort -u)
for image in $images; do
    if [[ "$image" == "ethereum-devops-toolkit"* ]]; then
        echo -e "${YELLOW}⚠️  Custom image detected: $image (ensure it's built and available)${NC}"
    else
        echo -e "${GREEN}✅ Standard image: $image${NC}"
    fi
done

echo -e "${GREEN}🎉 Kubernetes manifest validation completed successfully!${NC}"
echo -e "${YELLOW}💡 Next steps:${NC}"
echo -e "  1. Build Docker images: npm run docker:build"
echo -e "  2. Deploy to development: npm run k8s:deploy:dev"
echo -e "  3. Check deployment status: kubectl get pods -n ethereum-devops"