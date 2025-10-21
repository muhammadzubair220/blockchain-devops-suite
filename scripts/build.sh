#!/bin/bash

# Professional Build Script for Ethereum DevOps Toolkit - 2025 Edition
set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
IMAGE_NAME="ethereum-devops"
TAG=${1:-"latest"}
REGISTRY=${REGISTRY:-""}
BUILD_DATE=$(date -u +'%Y-%m-%dT%H:%M:%SZ')
GIT_COMMIT=$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")
VERSION=${VERSION:-"2.0.0"}

# Functions
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Build function
build_image() {
    local service=$1
    local dockerfile=$2
    local image_name=$3
    
    log_info "Building $service container..."
    
    docker build \
        --file "$dockerfile" \
        --tag "$image_name:$TAG" \
        --build-arg BUILD_DATE="$BUILD_DATE" \
        --build-arg GIT_COMMIT="$GIT_COMMIT" \
        --build-arg VERSION="$VERSION" \
        --build-arg NODE_ENV=production \
        --progress=plain \
        .
    
    if [ -n "$REGISTRY" ]; then
        docker tag "$image_name:$TAG" "$REGISTRY/$image_name:$TAG"
        log_success "Tagged $image_name for registry: $REGISTRY/$image_name:$TAG"
    fi
}

# Main build process
main() {
    log_info "🚀 Building Ethereum DevOps Toolkit containers..."
    log_info "📋 Build Configuration:"
    echo "   • Tag: $TAG"
    echo "   • Registry: ${REGISTRY:-"local"}"
    echo "   • Build Date: $BUILD_DATE"
    echo "   • Git Commit: $GIT_COMMIT"
    echo "   • Version: $VERSION"
    echo ""
    
    # Check if Docker is running
    if ! docker info >/dev/null 2>&1; then
        log_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
    
    # Build shared package first
    log_info "📦 Building shared package..."
    npm run build --workspace=packages/shared || {
        log_warning "Shared package build failed, continuing with Docker build..."
    }
    
    # Build API container
    build_image "API" "apps/api/Dockerfile" "${IMAGE_NAME}-api"
    
    # Build Web container
    build_image "Web" "apps/web/Dockerfile" "${IMAGE_NAME}-web"
    
    log_success "Build completed successfully!"
    echo ""
    
    # Show built images
    log_info "🐳 Built images:"
    docker images | grep -E "(${IMAGE_NAME}|REPOSITORY)" | head -10
    
    # Push to registry if specified
    if [ -n "$REGISTRY" ]; then
        log_info "📤 Pushing images to registry..."
        docker push "$REGISTRY/${IMAGE_NAME}-api:$TAG"
        docker push "$REGISTRY/${IMAGE_NAME}-web:$TAG"
        log_success "Images pushed to registry successfully!"
    fi
    
    # Security scan (if trivy is available)
    if command -v trivy >/dev/null 2>&1; then
        log_info "🔒 Running security scan..."
        trivy image --exit-code 0 --severity HIGH,CRITICAL "${IMAGE_NAME}-api:$TAG"
        trivy image --exit-code 0 --severity HIGH,CRITICAL "${IMAGE_NAME}-web:$TAG"
        log_success "Security scan completed!"
    else
        log_warning "Trivy not found. Skipping security scan. Install trivy for security scanning."
    fi
    
    echo ""
    log_success "🎉 All done! Your containers are ready for deployment."
    echo ""
    log_info "📝 Next steps:"
    echo "   • Test locally: docker-compose -f docker-compose.dev.yml up"
    echo "   • Deploy production: docker-compose up -d"
    echo "   • Monitor: docker-compose logs -f"
}

# Cleanup function
cleanup() {
    log_info "🧹 Cleaning up build cache..."
    docker builder prune -f >/dev/null 2>&1 || true
}

# Trap cleanup on exit
trap cleanup EXIT

# Run main function
main "$@"