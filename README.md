# Ethereum DevOps Toolkit

A comprehensive DevSecOps platform for Ethereum network testing, deployment automation, and monitoring. Built with modern cloud-native technologies and Web3 integration.

## 🚀 Features

- **Ethereum Network Management**: Deploy and monitor Ethereum nodes across multiple networks
- **CI/CD Pipelines**: Automated testing and deployment with security scanning
- **Web3 Integration**: Smart contract deployment and DApp automation
- **AI-Powered Insights**: Intelligent analysis and optimization recommendations
- **Security First**: Comprehensive vulnerability scanning and compliance monitoring
- **Cloud Native**: Built on AWS with Kubernetes orchestration

## 🏗️ Architecture

This project follows a microservices architecture with:

- **Frontend**: React 19 + Next.js 15 + TypeScript 5.3+
- **Backend**: Node.js 20+ + Express + TypeScript
- **Infrastructure**: AWS EKS + Terraform 1.6+
- **Databases**: PostgreSQL 16+ + Timestream + DocumentDB
- **Monitoring**: Prometheus + Grafana + CloudWatch
- **Security**: Integrated SAST/DAST scanning

## 📁 Project Structure

```
ethereum-devops-toolkit/
├── apps/
│   ├── web/                 # React frontend application
│   └── api/                 # Node.js backend API
├── packages/
│   └── shared/              # Shared TypeScript types and utilities
├── infrastructure/
│   └── terraform/           # AWS infrastructure as code
├── k8s/                     # Kubernetes manifests
└── docs/                    # Documentation
```

## 🛠️ Development Setup

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm 10+
- Docker 24.0+
- Docker Compose 2.20+
- AWS CLI 2.15+
- Terraform 1.6+
- kubectl 1.28+

### Installation

#### Option 1: Docker (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd ethereum-devops-toolkit
```

2. Start with Docker:
```bash
npm run docker:up
```

3. Access the application:
- Web Dashboard: http://localhost:3000
- API Server: http://localhost:3001

#### Option 2: Local Development

1. Clone the repository:
```bash
git clone <repository-url>
cd ethereum-devops-toolkit
```

2. Install dependencies:
```bash
npm install
```

3. Build shared packages:
```bash
npm run build
```

4. Start development servers:
```bash
npm run dev
```

## 🚀 Deployment

### AWS Infrastructure

1. Configure AWS credentials:
```bash
aws configure
```

2. Deploy infrastructure:
```bash
cd infrastructure/terraform
terraform init
terraform plan
terraform apply
```

### Application Deployment

#### Docker Deployment

1. Build container images:
```bash
npm run docker:build
```

2. Deploy with Docker Compose:
```bash
docker-compose up -d
```

#### Kubernetes Deployment

1. Deploy to development:
```bash
npm run k8s:deploy:dev
```

2. Deploy to production:
```bash
npm run k8s:deploy:prod
```

3. Or deploy manually:
```bash
kubectl apply -f k8s/
```

## 📊 Monitoring

- **Grafana Dashboard**: http://localhost:3000
- **Prometheus Metrics**: http://localhost:9090
- **Application Logs**: Available in CloudWatch

## 🔒 Security

- All communications encrypted with TLS 1.3
- RBAC enabled for Kubernetes
- Secrets managed with AWS Secrets Manager
- Regular security scanning with Snyk and Trivy

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Ethereum Foundation for inspiration
- AWS for cloud infrastructure
- Open source community for amazing tools

---

Built with ❤️ for the Ethereum ecosystem