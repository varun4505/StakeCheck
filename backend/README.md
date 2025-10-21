# TrustCheck Backend

Backend API server for the TrustCheck decentralized fact-checking dApp built on Polygon blockchain.

## Features

- **RESTful API** for content submission, voting, and fact-checker management
- **Event Indexing** for real-time blockchain synchronization
- **IPFS Integration** for decentralized content storage
- **SQLite Database** with Prisma ORM for caching and search
- **Real-time Metrics** and analytics
- **Reward Management** system
- **Comprehensive Logging** and error handling

## Tech Stack

- **Node.js** with TypeScript
- **Express.js** web framework
- **Prisma ORM** with SQLite database
- **Ethers.js** for blockchain interaction
- **Web3.Storage** for IPFS integration
- **Winston** for logging
- **Jest** for testing

## Prerequisites

- Node.js 18.0.0 or higher
- npm or yarn package manager
- Web3.Storage account and API token
- Polygon Amoy testnet access

## Installation

1. **Clone the repository and navigate to backend:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Setup:**
   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables in `.env`:**
   ```env
   # Database
   DATABASE_URL="file:./dev.db"
   
   # Blockchain
   POLYGON_RPC_URL=https://rpc-amoy.polygon.technology/
   POLYGON_CHAIN_ID=80002
   PRIVATE_KEY=your_private_key_here
   
   # Smart Contract Addresses (update with deployed addresses)
   CONTENT_REGISTRY_ADDRESS=0x...
   VOTING_CONSENSUS_ADDRESS=0x...
   # ... (see .env.example for all required addresses)
   
   # IPFS
   WEB3_STORAGE_TOKEN=your_web3_storage_token_here
   IPFS_GATEWAY_URL=https://w3s.link/ipfs/
   
   # API
   PORT=3001
   FRONTEND_URL=http://localhost:3000
   ```

5. **Database Setup:**
   ```bash
   # Generate Prisma client
   npm run generate
   
   # Run database migrations
   npm run migrate
   
   # (Optional) Seed database with test data
   npm run seed
   ```

## Development

1. **Start development server:**
   ```bash
   npm run dev
   ```

2. **Build for production:**
   ```bash
   npm run build
   ```

3. **Start production server:**
   ```bash
   npm start
   ```

4. **Run tests:**
   ```bash
   npm test
   ```

5. **Lint code:**
   ```bash
   npm run lint
   npm run lint:fix
   ```

## API Endpoints

### Content Management

- `GET /api/content` - Get paginated content list
- `GET /api/content/:id` - Get specific content
- `POST /api/content/submit` - Submit new content
- `GET /api/content/trending` - Get trending content
- `GET /api/content/search` - Search content

### Voting System

- `GET /api/voting/rounds` - Get voting rounds
- `GET /api/voting/rounds/:id` - Get specific voting round
- `POST /api/voting/rounds/:id/vote` - Submit vote
- `GET /api/voting/queue` - Get fact-checking queue
- `GET /api/voting/results/:roundId` - Get voting results

### Fact-Checker Management

- `GET /api/fact-checkers` - Get fact-checkers list
- `GET /api/fact-checkers/:address` - Get fact-checker profile
- `POST /api/fact-checkers/register` - Register new fact-checker
- `GET /api/fact-checkers/leaderboard` - Get leaderboard

### Rewards System

- `GET /api/rewards/claimable/:address` - Get claimable rewards
- `GET /api/rewards/history/:address` - Get reward history
- `POST /api/rewards/claim/:roundId` - Initiate reward claim
- `GET /api/rewards/stats` - Get reward statistics

### Platform Metrics

- `GET /api/metrics/overview` - Get platform overview
- `GET /api/metrics/content` - Get content metrics
- `GET /api/metrics/voting` - Get voting metrics
- `GET /api/metrics/performance` - Get performance metrics
- `GET /api/metrics/health` - Get system health

### IPFS Integration

- `POST /api/ipfs/upload` - Upload file to IPFS
- `POST /api/ipfs/upload-json` - Upload JSON to IPFS
- `GET /api/ipfs/retrieve/:cid` - Retrieve file from IPFS
- `GET /api/ipfs/info/:cid` - Get file info
- `GET /api/ipfs/gateway/:cid` - IPFS gateway proxy

## Database Schema

The backend uses Prisma with SQLite for data persistence. Key models include:

- **Content** - Submitted content and metadata
- **VotingRound** - Active and completed voting rounds
- **Vote** - Individual fact-checker votes
- **FactChecker** - Registered fact-checkers and stats
- **RewardClaim** - Reward claim records
- **BlockchainEvent** - Indexed blockchain events

## Event Indexing

The backend automatically indexes blockchain events from smart contracts:

- Content submissions
- Voting round creation and finalization
- Vote casting
- Reward claims
- Reputation updates
- SBT minting

Events are processed in real-time and stored in the database for fast querying.

## IPFS Integration

Content and reports are stored on IPFS via Web3.Storage:

- **Content Upload** - Files and metadata
- **Fact-Check Reports** - Evidence and verdicts
- **Content Metadata** - Extracted information
- **Gateway Proxy** - Direct IPFS access

## Logging and Monitoring

- **Winston** for structured logging
- **Health check** endpoint for monitoring
- **Performance metrics** tracking
- **Error handling** with proper HTTP status codes

## Security Features

- **Rate limiting** to prevent abuse
- **Input validation** on all endpoints
- **CORS** configuration for frontend access
- **Helmet** for security headers
- **Environment variable** protection

## Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm test -- --coverage
```

## Deployment

1. **Set production environment variables**
2. **Build the application:** `npm run build`
3. **Start the server:** `npm start`
4. **Set up process manager** (PM2, systemd, etc.)
5. **Configure reverse proxy** (nginx, Apache)
6. **Set up monitoring** and log aggregation

## Database Management

```bash
# View database in Prisma Studio
npm run studio

# Reset database (destructive!)
npx prisma migrate reset

# Deploy migrations to production
npx prisma migrate deploy
```

## Environment Variables

Key environment variables (see `.env.example` for complete list):

- `DATABASE_URL` - SQLite database connection
- `POLYGON_RPC_URL` - Polygon network RPC endpoint
- `WEB3_STORAGE_TOKEN` - IPFS storage authentication
- `PRIVATE_KEY` - Wallet private key for transactions
- Contract addresses for all deployed smart contracts

## Contributing

1. Follow TypeScript and ESLint configurations
2. Write tests for new features
3. Update API documentation
4. Follow semantic commit conventions
5. Ensure all tests pass before submitting

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Check the documentation
- Review existing GitHub issues
- Create new issue with detailed description
- Join community Discord/Telegram

---

Built with ❤️ for decentralized fact-checking and fighting misinformation.