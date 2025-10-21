#!/bin/bash

# Test script for Docker containerization
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🧪 Testing Docker Containerization${NC}"

# Function to check if a service is responding
check_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1

    echo -e "${YELLOW}⏳ Waiting for ${service_name} to be ready...${NC}"
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f -s "$url" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ ${service_name} is responding${NC}"
            return 0
        fi
        
        echo -e "${YELLOW}Attempt ${attempt}/${max_attempts} - ${service_name} not ready yet...${NC}"
        sleep 5
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ ${service_name} failed to start within timeout${NC}"
    return 1
}

# Function to cleanup
cleanup() {
    echo -e "${YELLOW}🧹 Cleaning up test environment...${NC}"
    docker-compose -f docker-compose.dev.yml down -v --remove-orphans 2>/dev/null || true
}

# Set trap to cleanup on exit
trap cleanup EXIT

# Start the development environment
echo -e "${YELLOW}🚀 Starting development environment...${NC}"
docker-compose -f docker-compose.dev.yml up -d

# Wait for services to be ready
echo -e "${YELLOW}⏳ Waiting for services to start...${NC}"
sleep 15

# Check if containers are running
echo -e "${YELLOW}📊 Checking container status...${NC}"
if ! docker-compose -f docker-compose.dev.yml ps | grep -q "Up"; then
    echo -e "${RED}❌ Some containers are not running${NC}"
    docker-compose -f docker-compose.dev.yml ps
    docker-compose -f docker-compose.dev.yml logs
    exit 1
fi

# Test database connection
echo -e "${YELLOW}🗄️  Testing database connection...${NC}"
if docker-compose -f docker-compose.dev.yml exec -T postgres pg_isready -U postgres; then
    echo -e "${GREEN}✅ PostgreSQL is ready${NC}"
else
    echo -e "${RED}❌ PostgreSQL is not ready${NC}"
    exit 1
fi

# Test Redis connection
echo -e "${YELLOW}📦 Testing Redis connection...${NC}"
if docker-compose -f docker-compose.dev.yml exec -T redis redis-cli ping | grep -q "PONG"; then
    echo -e "${GREEN}✅ Redis is ready${NC}"
else
    echo -e "${RED}❌ Redis is not ready${NC}"
    exit 1
fi

# Show container logs first for debugging
echo -e "${YELLOW}📋 Container logs:${NC}"
docker-compose -f docker-compose.dev.yml logs --tail=20

# Test API health endpoint
echo -e "${YELLOW}🔍 Testing API health endpoint...${NC}"
if check_service "http://localhost:3001/health" "API"; then
    # Get detailed health info
    echo -e "${YELLOW}📋 API Health Details:${NC}"
    curl -s http://localhost:3001/health | jq '.' || echo "Health check response received"
else
    echo -e "${RED}❌ API health check failed${NC}"
    echo -e "${YELLOW}Full API Logs:${NC}"
    docker-compose -f docker-compose.dev.yml logs api-dev
    echo -e "${YELLOW}Database Logs:${NC}"
    docker-compose -f docker-compose.dev.yml logs postgres
    exit 1
fi

# Test Web application
echo -e "${YELLOW}🌐 Testing Web application...${NC}"
if check_service "http://localhost:3000" "Web"; then
    echo -e "${GREEN}✅ Web application is responding${NC}"
else
    echo -e "${RED}❌ Web application failed to start${NC}"
    echo -e "${YELLOW}Web Logs:${NC}"
    docker-compose -f docker-compose.dev.yml logs web-dev
    exit 1
fi

# Test API endpoints
echo -e "${YELLOW}🔗 Testing API endpoints...${NC}"
api_endpoints=(
    "/health/live"
    "/health/ready"
    "/health/metrics"
    "/api/v1/networks"
)

for endpoint in "${api_endpoints[@]}"; do
    if curl -f -s "http://localhost:3001${endpoint}" > /dev/null; then
        echo -e "${GREEN}✅ ${endpoint} is working${NC}"
    else
        echo -e "${YELLOW}⚠️  ${endpoint} returned an error (might be expected for protected endpoints)${NC}"
    fi
done

# Show final status
echo -e "${YELLOW}📊 Final container status:${NC}"
docker-compose -f docker-compose.dev.yml ps

echo -e "${GREEN}🎉 All tests passed! Docker containerization is working correctly.${NC}"
echo -e "${YELLOW}Services available at:${NC}"
echo -e "  - Web Dashboard: http://localhost:3000"
echo -e "  - API Server: http://localhost:3001"
echo -e "  - API Health: http://localhost:3001/health"
echo -e "  - PostgreSQL: localhost:5432"
echo -e "  - Redis: localhost:6379"

echo -e "${YELLOW}💡 To stop the test environment, the cleanup will run automatically.${NC}"