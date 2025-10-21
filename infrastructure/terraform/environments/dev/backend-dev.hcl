# Terraform Backend Configuration for Development Environment
# Usage: terraform init -backend-config=backend-dev.hcl

bucket         = "ethereum-devops-toolkit-terraform-state-dev"
key            = "environments/dev/terraform.tfstate"
region         = "us-west-1"
encrypt        = true
dynamodb_table = "ethereum-devops-toolkit-terraform-state-lock-dev"

# Optional: Use different AWS profile for state management
# profile = "terraform-state-profile"

# Optional: Use role assumption for cross-account state management
# role_arn = "arn:aws:iam::ACCOUNT-ID:role/TerraformStateRole"