# Ethereum DevOps Toolkit - Web Dashboard

A comprehensive React dashboard for managing Ethereum networks, CI/CD pipelines, and DevSecOps workflows.

## Features

- **Dashboard Overview**: Real-time status of networks, pipelines, and security scans
- **Network Management**: Monitor and manage Ethereum networks and nodes
- **Pipeline Management**: CI/CD pipeline orchestration and monitoring
- **Security Center**: Vulnerability scanning and compliance monitoring
- **Web3 Integration**: Wallet authentication and blockchain interactions
- **AI-Powered Insights**: Intelligent recommendations and analysis

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Headless UI
- **State Management**: Zustand + React Query
- **Web3**: Wagmi + Viem
- **Icons**: Heroicons

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Copy environment variables:
```bash
cp .env.example .env.local
```

3. Update environment variables in `.env.local`

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
src/
├── app/                    # Next.js 14 App Router
│   ├── dashboard/         # Dashboard pages
│   ├── networks/          # Network management pages
│   ├── pipelines/         # Pipeline management pages
│   ├── security/          # Security pages
│   └── layout.tsx         # Root layout
├── components/            # React components
│   ├── dashboard/         # Dashboard-specific components
│   ├── layout/           # Layout components (sidebar, header)
│   ├── ui/               # Reusable UI components
│   └── auth/             # Authentication components
├── hooks/                # Custom React hooks
├── lib/                  # Utility libraries
└── types/                # TypeScript type definitions
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking

## Environment Variables

See `.env.example` for all available environment variables.

Key variables:
- `NEXT_PUBLIC_API_URL` - Backend API URL
- `NEXT_PUBLIC_WS_URL` - WebSocket URL for real-time updates
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` - WalletConnect project ID

## Development

### Adding New Pages

1. Create page in `src/app/[route]/page.tsx`
2. Add layout if needed in `src/app/[route]/layout.tsx`
3. Update navigation in `src/components/layout/Navigation.tsx`

### Styling Guidelines

- Use Tailwind CSS utility classes
- Follow the design system defined in `tailwind.config.js`
- Use custom CSS classes sparingly (defined in `globals.css`)

### State Management

- Use React Query for server state
- Use Zustand for client state
- Use React Context for theme/auth state

## Deployment

The app is configured for deployment on Vercel, Netlify, or any platform supporting Next.js.

Build command: `npm run build`
Start command: `npm run start`

## Contributing

1. Follow the existing code style
2. Add TypeScript types for all new code
3. Test components thoroughly
4. Update documentation as needed