# Terraform Backend Configuration for Staging Environment
# Usage: terraform init -backend-config=backend-staging.hcl

bucket         = "ethereum-devops-toolkit-terraform-state-staging"
key            = "environments/staging/terraform.tfstate"
region         = "us-west-1"
encrypt        = true
dynamodb_table = "ethereum-devops-toolkit-terraform-state-lock-staging"

# Optional: Use different AWS profile for state management
# profile = "terraform-state-profile"

# Optional: Use role assumption for cross-account state management
# role_arn = "arn:aws:iam::STAGING-ACCOUNT-ID:role/TerraformStateRole"