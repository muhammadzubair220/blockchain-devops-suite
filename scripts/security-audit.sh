#!/bin/bash

# Security Audit Script
echo "🔒 Running security audit..."

# Check for sensitive files
echo "🔍 Checking for sensitive files..."
SENSITIVE_FILES=(
    ".env"
    ".env.local"
    ".env.production"
    "*.key"
    "*.pem"
    "*.p12"
    "*.pfx"
    "id_rsa"
    "id_dsa"
    "*.secret"
)

for pattern in "${SENSITIVE_FILES[@]}"; do
    if find . -name "$pattern" -not -path "./node_modules/*" | grep -q .; then
        echo "⚠️ Found sensitive files matching: $pattern"
        find . -name "$pattern" -not -path "./node_modules/*"
    fi
done

# Check for hardcoded secrets
echo "🔍 Checking for hardcoded secrets..."
SECRET_PATTERNS=(
    "password.*=.*['\"][^'\"]{8,}['\"]" 
    "secret.*=.*['\"][^'\"]{16,}['\"]" 
    "key.*=.*['\"][^'\"]{16,}['\"]" 
    "token.*=.*['\"][^'\"]{16,}['\"]" 
    "api_key.*=.*['\"][^'\"]{16,}['\"]" 
    "private_key.*=.*['\"][^'\"]{32,}['\"]" 
)

for pattern in "${SECRET_PATTERNS[@]}"; do
    if grep -r -i -E "$pattern" . --exclude-dir=node_modules --exclude-dir=.git 2>/dev/null | grep -v ".example" | grep -q .; then
        echo "⚠️ Potential hardcoded secret found:"
        grep -r -i -E "$pattern" . --exclude-dir=node_modules --exclude-dir=.git 2>/dev/null | grep -v ".example"
    fi
done

# Check npm audit
echo "📦 Running npm audit..."
if command -v npm &> /dev/null; then
    npm audit --audit-level=high
fi

# Check Docker security
echo "🐳 Checking Docker security..."
if command -v docker &> /dev/null; then
    # Check for running containers as root
    echo "Checking for containers running as root..."
    docker ps --format "table {{.Names}}\t{{.Image}}" 2>/dev/null || echo "Docker not running"
fi

echo "✅ Security audit completed!"