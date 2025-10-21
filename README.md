# StakeCheck - Decentralized Fact-Checking dApp

## Overview

StakeCheck is a comprehensive decentralized fact-checking platform built on Polygon that combines blockchain technology, economic incentives, and IPFS storage to create a transparent, community-driven fact-verification ecosystem. The platform enables users to submit content for verification while allowing registered fact-checkers to stake tokens and vote on content authenticity.

## Core Features

- **🔗 Blockchain-Native**: Built on Polygon for fast, low-cost transactions
- **💰 Economic Incentives**: Staking mechanism aligns fact-checker incentives with accuracy
- **📱 Frontend**: React-based dApp with Web3 wallet integration
- **🗄️ Backend API**: Express.js server with real-time blockchain event indexing
- **📁 Decentralized Storage**: IPFS integration via Web3.Storage for content persistence
- **🔐 Security First**: Multi-layered security with rate limiting and input validation. JWT for Authentication

## Architecture Overview

### System Components

```
┌──────────────────────────────────────────────────────────┐
│                Frontend (React dApp)                     │
│  - React 19 + TypeScript + TailwindCSS                  │
│  - Ethers.js for Web3 interaction                       │
│  - React Router for navigation                          │
│  - TanStack Query for data fetching                     │
│  - Zustand for state management                         │
│  - Radix UI components                                  │
└──────────────┬───────────────────────────────────────────┘
               │
       ┌───────┴───────┬──────────────┬──────────────┐
       ▼               ▼              ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   Backend    │ │   Polygon    │ │     IPFS     │ │   Database   │
│   REST API   │ │  Blockchain  │ │ (Web3.Storage)│ │   (SQLite)   │
│              │ │              │ │              │ │              │
│ - Express.js │ │ - Smart      │ │ - Content    │ │ - Prisma ORM │
│ - Event      │ │   Contracts  │ │   Storage    │ │ - Fact-check │
│   Indexer    │ │ - TRUST      │ │ - Metadata   │ │   data       │
│ - Real-time  │ │   Token      │ │ - Reports    │ │ - Voting     │
│   metrics    │ │ - Staking    │ │              │ │   records    │
│ - IPFS proxy │ │   mechanism  │ │              │ │ - Metrics    │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
```

### Technology Stack

**Frontend:**
- React 19 with TypeScript
- TailwindCSS + Radix UI components
- Ethers.js 6.x for blockchain interaction
- React Router for SPA navigation
- TanStack Query for server state management
- Zustand for client state management

**Backend:**
- Node.js 18+ with TypeScript
- Express.js web framework
- Prisma ORM with SQLite database
- Winston for structured logging
- Jest for testing
- Docker & Docker Compose for deployment

**Blockchain:**
- Polygon (Mainnet & Amoy Testnet)
- Solidity ^0.8.24 smart contracts
- OpenZeppelin security libraries
- Hardhat development environment

**Storage & Infrastructure:**
- IPFS via Web3.Storage
- SQLite for caching and analytics
- Docker containerization
- GitHub Actions CI/CD

## Smart Contract Architecture

The platform uses a streamlined smart contract design focused on core functionality:

### Core Contracts

1. **TrustToken (TRUST)**
   - ERC20 token for staking and governance
   - Used for fact-checker registration fees
   - Staked during voting with economic incentives
   - Located: `contracts/contracts/TrustToken.sol`

2. **TrustCheck (Main Contract)**
   - Central contract managing the entire fact-checking process
   - Handles content submission, voting, and reward distribution
   - Integrates with TrustToken for staking mechanism
   - Located: `contracts/contracts/TrustCheck.sol`

3. **ContentRegistry**
   - Simplified content submission and storage
   - Manages IPFS hash references
   - Located: `contracts/core/ContentRegistry.sol`

### Current Implementation Features

- **Fact-Checker Registration**: Users stake TRUST tokens to become verified fact-checkers
- **Content Submission**: Anyone can submit content by providing IPFS hash
- **Staked Voting**: Registered fact-checkers vote with staked TRUST tokens
- **Economic Incentives**: Winners receive their stake back plus rewards from losers
- **Reputation System**: Track accuracy and build credibility over time
- **Time-bounded Voting**: 7-day voting periods with automatic resolution

## Platform Workflow

### How StakeCheck Works

1. **Content Submission**
   - Users upload content to IPFS via Web3.Storage
   - Submit IPFS hash to the TrustCheck smart contract
   - Content becomes available for fact-checking

2. **Fact-Checker Registration**
   - Users stake 1000 TRUST tokens to register as fact-checkers
   - Registration provides voting rights on submitted content
   - Starting reputation score of 100 points

3. **Voting Process**
   - Registered fact-checkers can vote on content authenticity
   - Minimum stake of 100 TRUST tokens required per vote
   - Vote options: True (verified) or False (misinformation)
   - 7-day voting period for each content item

4. **Consensus & Resolution**
   - After voting period ends, verdict determined by staked weight
   - Winners receive their stake back plus proportional rewards
   - Losers forfeit their stake as penalties
   - Reputation scores updated based on accuracy

### Economic Model

- **Registration Fee**: 1000 TRUST tokens (one-time)
- **Minimum Vote Stake**: 100 TRUST tokens per vote
- **Reward Distribution**: Losers' stakes distributed to winners
- **Reputation Impact**: +10 points for correct votes
- **Starting Reputation**: 100 points for new fact-checkers

## Backend API Features

The Express.js backend provides comprehensive REST API endpoints:

### Core API Routes

- **`/api/content`** - Content management and submission
- **`/api/voting`** - Voting operations and round management  
- **`/api/fact-checkers`** - Fact-checker registration and profiles
- **`/api/rewards`** - Reward claims and distribution tracking
- **`/api/metrics`** - Platform analytics and statistics
- **`/api/ipfs`** - IPFS upload and retrieval proxy

### Database Schema (Prisma + SQLite)

The backend maintains a comprehensive database for fast querying:

- **Content** - Submitted content with metadata and IPFS hashes
- **VotingRound** - Active and completed voting sessions
- **Vote** - Individual fact-checker votes with stakes
- **FactChecker** - User profiles, reputation, and statistics
- **RewardClaim** - Reward distribution records
- **BlockchainEvent** - Indexed smart contract events
- **SystemMetrics** - Platform-wide analytics

### Real-time Features

- **Event Indexing**: Automatic blockchain event monitoring and database sync
- **Health Monitoring**: Backend and IPFS status tracking
- **Rate Limiting**: API protection against abuse
- **Structured Logging**: Winston-based logging with file persistence
- **Error Handling**: Comprehensive error tracking and reporting

## Project Structure

```
StakeCheck/
├── README.md                 # This file
├── frontend/                 # React dApp
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Application pages/routes
│   │   ├── services/        # API client and blockchain services
│   │   ├── contexts/        # Web3 and app state management
│   │   ├── hooks/           # Custom React hooks
│   │   └── utils/           # Helper functions
│   ├── package.json
│   └── tailwind.config.js
├── backend/                  # Express.js API server
│   ├── src/
│   │   ├── routes/          # API endpoint definitions
│   │   ├── services/        # Business logic and blockchain indexing
│   │   ├── utils/           # Database, logging, and blockchain utils
│   │   ├── middleware/      # Express middleware
│   │   └── scripts/         # Database seeding and maintenance
│   ├── prisma/              # Database schema and migrations
│   ├── logs/                # Application logs
│   ├── Dockerfile
│   ├── docker-compose.yml
│   └── package.json
└── contracts/                # Smart contracts
    ├── contracts/           # Main contract files
    ├── core/                # Core contract modules
    ├── tokens/              # Token contracts
    ├── scripts/             # Deployment scripts
    ├── hardhat.config.js
    └── package.json
```

## Getting Started

### Prerequisites

- **Node.js** 18.0.0 or higher
- **npm** or **yarn** package manager
- **MetaMask** or compatible Web3 wallet
- **Web3.Storage** account for IPFS access
- **Polygon Amoy testnet** access and test tokens

### Quick Start

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd StakeCheck
   ```

2. **Install dependencies for all modules:**
   ```bash
   # Backend setup
   cd backend
   npm install
   
   # Frontend setup
   cd ../frontend
   npm install
   
   # Contracts setup
   cd ../contracts
   npm install
   ```

3. **Environment Configuration:**

   **Backend** (`backend/.env`):
   ```env
   # Database
   DATABASE_URL="file:./dev.db"
   
   # Blockchain
   POLYGON_RPC_URL=https://rpc-amoy.polygon.technology/
   POLYGON_CHAIN_ID=80002
   PRIVATE_KEY=your_private_key_here
   
   # IPFS
   WEB3_STORAGE_TOKEN=your_web3_storage_token
   IPFS_GATEWAY_URL=https://w3s.link/ipfs/
   
   # API
   PORT=3001
   FRONTEND_URL=http://localhost:3000
   ```

   **Contracts** (`contracts/.env`):
   ```env
   POLYGON_AMOY_RPC_URL=https://rpc-amoy.polygon.technology/
   PRIVATE_KEY=your_private_key_here
   POLYGONSCAN_API_KEY=your_polygonscan_api_key
   ```

### Development Setup

4. **Smart Contract Deployment:**
   ```bash
   cd contracts
   npx hardhat compile
   npx hardhat run scripts/deploy.js --network amoy
   ```

5. **Backend Setup:**
   ```bash
   cd backend
   npm run generate    # Generate Prisma client
   npm run migrate     # Run database migrations
   npm run seed        # Populate with test data
   npm run dev         # Start development server
   ```

6. **Frontend Setup:**
   ```bash
   cd frontend
   npm start          # Start React development server
   ```

### Docker Deployment

For production or quick setup:

```bash
cd backend
docker-compose up --build
```

### Testing

```bash
# Backend tests
cd backend
npm test

# Contract tests
cd contracts
npx hardhat test

# Frontend tests
cd frontend
npm test
```

## API Documentation

### Core Endpoints

**Health Check:**
- `GET /health` - Backend status and uptime

**Content Management:**
- `GET /api/content` - List submitted content
- `POST /api/content` - Submit new content for fact-checking
- `GET /api/content/:id` - Get specific content details

**Voting System:**
- `GET /api/voting/rounds` - List active voting rounds
- `POST /api/voting/vote` - Cast a vote on content
- `GET /api/voting/results/:contentId` - Get voting results

**Fact-Checker Management:**
- `GET /api/fact-checkers` - List registered fact-checkers
- `GET /api/fact-checkers/:address` - Get fact-checker profile
- `POST /api/fact-checkers/register` - Register as fact-checker

**Rewards & Metrics:**
- `GET /api/rewards/claims` - List reward claims
- `GET /api/metrics/system` - Platform statistics
- `GET /api/metrics/user/:address` - User-specific metrics

### Frontend Routes

- `/` - Home page with platform overview
- `/submit` - Content submission interface
- `/queue` - Active voting queue for fact-checkers
- `/results` - Completed fact-checks and verdicts
- `/trending` - Popular and trending content
- `/account` - User profile and statistics
- `/content/:id` - Detailed content view with voting interface



