#!/bin/bash

# Docker development script for Ethereum DevOps Toolkit
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

COMMAND=${1:-up}

echo -e "${GREEN}🐳 Docker Development Environment${NC}"

case $COMMAND in
    "up"|"start")
        echo -e "${YELLOW}🚀 Starting development environment...${NC}"
        docker-compose -f docker-compose.dev.yml up -d
        
        echo -e "${YELLOW}⏳ Waiting for services to be ready...${NC}"
        sleep 10
        
        # Check service health
        echo -e "${YELLOW}🔍 Checking service health...${NC}"
        docker-compose -f docker-compose.dev.yml ps
        
        echo -e "${GREEN}✅ Development environment is ready!${NC}"
        echo -e "${YELLOW}Services available at:${NC}"
        echo -e "  - Web: http://localhost:3000"
        echo -e "  - API: http://localhost:3001"
        echo -e "  - PostgreSQL: localhost:5432"
        echo -e "  - Redis: localhost:6379"
        ;;
        
    "down"|"stop")
        echo -e "${YELLOW}🛑 Stopping development environment...${NC}"
        docker-compose -f docker-compose.dev.yml down
        echo -e "${GREEN}✅ Development environment stopped${NC}"
        ;;
        
    "restart")
        echo -e "${YELLOW}🔄 Restarting development environment...${NC}"
        docker-compose -f docker-compose.dev.yml down
        docker-compose -f docker-compose.dev.yml up -d
        echo -e "${GREEN}✅ Development environment restarted${NC}"
        ;;
        
    "logs")
        SERVICE=${2:-""}
        if [ -z "$SERVICE" ]; then
            docker-compose -f docker-compose.dev.yml logs -f
        else
            docker-compose -f docker-compose.dev.yml logs -f $SERVICE
        fi
        ;;
        
    "build")
        echo -e "${YELLOW}🔨 Building development images...${NC}"
        docker-compose -f docker-compose.dev.yml build --no-cache
        echo -e "${GREEN}✅ Development images built${NC}"
        ;;
        
    "clean")
        echo -e "${YELLOW}🧹 Cleaning up development environment...${NC}"
        docker-compose -f docker-compose.dev.yml down -v --remove-orphans
        docker system prune -f
        echo -e "${GREEN}✅ Development environment cleaned${NC}"
        ;;
        
    "shell")
        SERVICE=${2:-api-dev}
        echo -e "${YELLOW}🐚 Opening shell in ${SERVICE}...${NC}"
        docker-compose -f docker-compose.dev.yml exec $SERVICE sh
        ;;
        
    "status")
        echo -e "${YELLOW}📊 Development environment status:${NC}"
        docker-compose -f docker-compose.dev.yml ps
        ;;
        
    *)
        echo -e "${RED}❌ Unknown command: ${COMMAND}${NC}"
        echo -e "${YELLOW}Available commands:${NC}"
        echo -e "  up/start    - Start development environment"
        echo -e "  down/stop   - Stop development environment"
        echo -e "  restart     - Restart development environment"
        echo -e "  logs [svc]  - Show logs (optionally for specific service)"
        echo -e "  build       - Build development images"
        echo -e "  clean       - Clean up development environment"
        echo -e "  shell [svc] - Open shell in service (default: api-dev)"
        echo -e "  status      - Show development environment status"
        exit 1
        ;;
esac