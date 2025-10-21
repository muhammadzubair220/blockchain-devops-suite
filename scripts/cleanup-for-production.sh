#!/bin/bash

# Production Cleanup Script
echo "🧹 Cleaning up project for production deployment..."

# Remove Kiro IDE files
echo "📁 Removing Kiro IDE files..."
rm -rf .kiro

# Remove development-only files
echo "📁 Removing development files..."
rm -f docker-compose.simple.yml
rm -f apps/web/src/simple-server.js
rm -f apps/api/src/simple-server.js
rm -f apps/api/src/minimal-server.js
rm -f scripts/test-simple.sh
rm -f scripts/fix-web-nextjs.sh
rm -f scripts/fix-nextjs-dependencies.sh
rm -f apps/web/src/polyfills/reflect.js

# Remove development scripts
echo "📁 Removing development scripts..."
rm -f scripts/debug-api.sh
rm -f scripts/cleanup-docker.sh
rm -f scripts/check-docker-status.sh
rm -f scripts/fix-docker-issues.sh
rm -f scripts/start-docker-step-by-step.sh

# Remove development documentation
echo "📁 Removing development documentation..."
rm -f VALIDATION_CHECKLIST.md
rm -f IMPLEMENTATION_STATUS.md
rm -f CONTAINERIZATION.md
rm -f SECURITY_AUDIT.md

# Remove temporary files
echo "🗑️ Removing temporary files..."
find . -name "*.tmp" -delete
find . -name "*.log" -delete
find . -name ".DS_Store" -delete
find . -name "Thumbs.db" -delete

# Remove node_modules from source (will be rebuilt)
echo "📦 Cleaning node_modules..."
rm -rf node_modules
rm -rf apps/*/node_modules
rm -rf packages/*/node_modules

# Remove build artifacts
echo "🏗️ Cleaning build artifacts..."
rm -rf apps/web/.next
rm -rf apps/*/dist
rm -rf packages/*/dist

# Remove IDE files
echo "💻 Removing IDE files..."
rm -rf .vscode
rm -rf .idea
rm -f *.code-workspace

# Remove sensitive files
echo "🔒 Removing sensitive files..."
find . -name ".env.local" -delete
find . -name ".env.production" -delete

echo "✅ Cleanup completed!"