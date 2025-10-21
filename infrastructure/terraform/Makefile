# Makefile for Multi-Environment Terraform Management
# Ethereum DevOps Toolkit Infrastructure

.PHONY: help init plan apply destroy validate fmt lint clean

# Default environment
ENV ?= dev
REGION ?= us-west-1

# Colors for output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[0;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

# Help target
help: ## Show this help message
	@echo "$(BLUE)Ethereum DevOps Toolkit - Infrastructure Management$(NC)"
	@echo ""
	@echo "$(YELLOW)Usage:$(NC)"
	@echo "  make <target> [ENV=<environment>]"
	@echo ""
	@echo "$(YELLOW)Available targets:$(NC)"
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  $(GREEN)%-15s$(NC) %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo ""
	@echo "$(YELLOW)Available environments:$(NC)"
	@echo "  $(GREEN)dev$(NC)      - Development environment"
	@echo "  $(GREEN)staging$(NC)  - Staging environment"
	@echo "  $(GREEN)prod$(NC)     - Production environment"
	@echo ""
	@echo "$(YELLOW)Examples:$(NC)"
	@echo "  make plan ENV=dev"
	@echo "  make apply ENV=staging"
	@echo "  make destroy ENV=prod"

# Validate environment
validate-env:
	@if [ "$(ENV)" != "dev" ] && [ "$(ENV)" != "staging" ] && [ "$(ENV)" != "prod" ]; then \
		echo "$(RED)Error: Invalid environment '$(ENV)'. Use: dev, staging, or prod$(NC)"; \
		exit 1; \
	fi

# Initialize Terraform
init: validate-env ## Initialize Terraform for the specified environment
	@echo "$(BLUE)Initializing Terraform for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && \
		terraform init -backend-config=backend-$(ENV).hcl -reconfigure

# Validate Terraform configuration
validate: validate-env ## Validate Terraform configuration
	@echo "$(BLUE)Validating Terraform configuration for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && terraform validate

# Format Terraform files
fmt: ## Format all Terraform files
	@echo "$(BLUE)Formatting Terraform files...$(NC)"
	@terraform fmt -recursive .

# Plan Terraform changes
plan: validate-env init ## Plan Terraform changes
	@echo "$(BLUE)Planning Terraform changes for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && \
		terraform plan -var-file=terraform.tfvars -out=tfplan

# Apply Terraform changes
apply: validate-env ## Apply Terraform changes
	@echo "$(YELLOW)Applying Terraform changes for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && \
		if [ -f tfplan ]; then \
			terraform apply tfplan; \
		else \
			echo "$(RED)No plan file found. Run 'make plan ENV=$(ENV)' first.$(NC)"; \
			exit 1; \
		fi

# Apply with auto-approve (use with caution)
apply-auto: validate-env init ## Apply Terraform changes with auto-approve
	@echo "$(RED)Auto-applying Terraform changes for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && \
		terraform apply -var-file=terraform.tfvars -auto-approve

# Destroy infrastructure
destroy: validate-env ## Destroy Terraform infrastructure
	@echo "$(RED)WARNING: This will destroy all infrastructure in $(ENV) environment!$(NC)"
	@read -p "Are you sure? Type 'yes' to continue: " confirm && [ "$$confirm" = "yes" ]
	@cd environments/$(ENV) && \
		terraform destroy -var-file=terraform.tfvars

# Show Terraform output
output: validate-env ## Show Terraform outputs
	@echo "$(BLUE)Terraform outputs for $(ENV) environment:$(NC)"
	@cd environments/$(ENV) && terraform output

# Show Terraform state
state: validate-env ## Show Terraform state
	@echo "$(BLUE)Terraform state for $(ENV) environment:$(NC)"
	@cd environments/$(ENV) && terraform state list

# Refresh Terraform state
refresh: validate-env ## Refresh Terraform state
	@echo "$(BLUE)Refreshing Terraform state for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && \
		terraform refresh -var-file=terraform.tfvars

# Import existing resource
import: validate-env ## Import existing AWS resource (usage: make import ENV=dev RESOURCE=aws_vpc.main ID=vpc-12345)
	@if [ -z "$(RESOURCE)" ] || [ -z "$(ID)" ]; then \
		echo "$(RED)Error: RESOURCE and ID must be specified$(NC)"; \
		echo "Usage: make import ENV=$(ENV) RESOURCE=aws_vpc.main ID=vpc-12345"; \
		exit 1; \
	fi
	@echo "$(BLUE)Importing $(RESOURCE) with ID $(ID) for $(ENV) environment...$(NC)"
	@cd environments/$(ENV) && \
		terraform import $(RESOURCE) $(ID)

# Lint Terraform files
lint: ## Lint Terraform files with tflint
	@echo "$(BLUE)Linting Terraform files...$(NC)"
	@if command -v tflint >/dev/null 2>&1; then \
		find . -name "*.tf" -exec dirname {} \; | sort -u | xargs -I {} sh -c 'echo "Linting {}" && cd {} && tflint'; \
	else \
		echo "$(YELLOW)tflint not found. Install it from: https://github.com/terraform-linters/tflint$(NC)"; \
	fi

# Security scan with checkov
security: ## Run security scan with checkov
	@echo "$(BLUE)Running security scan...$(NC)"
	@if command -v checkov >/dev/null 2>&1; then \
		checkov -d . --framework terraform; \
	else \
		echo "$(YELLOW)checkov not found. Install it with: pip install checkov$(NC)"; \
	fi

# Clean temporary files
clean: ## Clean temporary files
	@echo "$(BLUE)Cleaning temporary files...$(NC)"
	@find . -name "*.tfplan" -delete
	@find . -name "tfplan" -delete
	@find . -name ".terraform.lock.hcl" -delete
	@find . -name ".terraform" -type d -exec rm -rf {} + 2>/dev/null || true

# Show costs (requires infracost)
cost: validate-env ## Show infrastructure costs
	@echo "$(BLUE)Calculating infrastructure costs for $(ENV) environment...$(NC)"
	@if command -v infracost >/dev/null 2>&1; then \
		cd environments/$(ENV) && \
		infracost breakdown --path . --terraform-var-file terraform.tfvars; \
	else \
		echo "$(YELLOW)infracost not found. Install it from: https://www.infracost.io/docs/$(NC)"; \
	fi

# Generate documentation
docs: ## Generate Terraform documentation
	@echo "$(BLUE)Generating Terraform documentation...$(NC)"
	@if command -v terraform-docs >/dev/null 2>&1; then \
		terraform-docs markdown table --output-file README.md modules/vpc/; \
		echo "$(GREEN)Documentation generated for VPC module$(NC)"; \
	else \
		echo "$(YELLOW)terraform-docs not found. Install it from: https://terraform-docs.io/$(NC)"; \
	fi

# Setup development environment
setup-dev: ## Setup development environment with required tools
	@echo "$(BLUE)Setting up development environment...$(NC)"
	@echo "Installing required tools..."
	@if command -v brew >/dev/null 2>&1; then \
		brew install terraform tflint terraform-docs infracost checkov; \
	elif command -v apt-get >/dev/null 2>&1; then \
		sudo apt-get update && sudo apt-get install -y terraform; \
		pip3 install checkov; \
	else \
		echo "$(YELLOW)Please install terraform, tflint, terraform-docs, infracost, and checkov manually$(NC)"; \
	fi

# Multi-environment operations
plan-all: ## Plan changes for all environments
	@for env in dev staging prod; do \
		echo "$(BLUE)Planning for $$env environment...$(NC)"; \
		make plan ENV=$$env || exit 1; \
	done

validate-all: ## Validate all environments
	@for env in dev staging prod; do \
		echo "$(BLUE)Validating $$env environment...$(NC)"; \
		make validate ENV=$$env || exit 1; \
	done

# Workspace management
workspace-list: validate-env ## List Terraform workspaces
	@cd environments/$(ENV) && terraform workspace list

workspace-new: validate-env ## Create new Terraform workspace (usage: make workspace-new ENV=dev WORKSPACE=feature-branch)
	@if [ -z "$(WORKSPACE)" ]; then \
		echo "$(RED)Error: WORKSPACE must be specified$(NC)"; \
		echo "Usage: make workspace-new ENV=$(ENV) WORKSPACE=feature-branch"; \
		exit 1; \
	fi
	@cd environments/$(ENV) && terraform workspace new $(WORKSPACE)

workspace-select: validate-env ## Select Terraform workspace (usage: make workspace-select ENV=dev WORKSPACE=feature-branch)
	@if [ -z "$(WORKSPACE)" ]; then \
		echo "$(RED)Error: WORKSPACE must be specified$(NC)"; \
		echo "Usage: make workspace-select ENV=$(ENV) WORKSPACE=feature-branch"; \
		exit 1; \
	fi
	@cd environments/$(ENV) && terraform workspace select $(WORKSPACE)