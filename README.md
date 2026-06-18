# 🗳️ Blockchain Voting System (Ballot)

A decentralized voting system built on Ethereum using Solidity, Hardhat, and TypeScript. The contract is deployed on the **Sepolia testnet** and all votes are permanently recorded on the blockchain.

---

## 📁 Project Structure

```
ballot-project/
├── artifacts/                      # Auto-generated compiled contract ABIs & bytecode
├── cache/                          # Hardhat compilation cache
├── contracts/
│   └── Ballot.sol                  # Main voting smart contract
├── node_modules/                   # Installed npm dependencies
├── scripts/
│   ├── deploy.ts                   # Deploy to Sepolia + auto-verify on Etherscan
│   ├── interact.ts                 # Automated interaction script
│   └── vote-interactive.ts         # Interactive CLI voting menu
├── test/
│   └── Ballot.test.ts              # 26 tests covering all contract functions
├── typechain-types/                # Auto-generated TypeScript types for contract
│   ├── factories/
│   ├── Ballot.ts
│   ├── common.ts
│   ├── hardhat.d.ts
│   └── index.ts
├── .env                            # Your private keys and API URLs (never commit this)
├── .env.example                    # Template showing required environment variables
├── .gitignore                      # Excludes .env, node_modules, artifacts from git
├── hardhat.config.ts               # Hardhat + Sepolia network configuration
├── package.json                    # Project dependencies and npm scripts
├── package-lock.json               # Locked dependency versions
├── tsconfig.json                   # TypeScript compiler configuration
└── README.md                       # This file
```

> `artifacts/`, `cache/`, `node_modules/`, and `typechain-types/` are auto-generated — they are excluded from git via `.gitignore` and recreated by running `npm install` and `npx hardhat compile`.

---

## ⚙️ Tech Stack

| Tool | Purpose |
|---|---|
| Solidity 0.8.20 | Smart contract language |
| Hardhat | Compile, test, and deploy framework |
| TypeScript | Scripting language for all Hardhat scripts |
| Ethers.js v6 | Blockchain interaction library |
| TypeChain | Auto-generates TypeScript types from ABI |
| Sepolia Testnet | Ethereum test network (no real ETH) |
| Alchemy | Free RPC provider to connect to Sepolia |
| Etherscan | Block explorer to verify transactions |

---

## 📜 Contract Features

| Feature | Description |
|---|---|
| Proposals | Deploy with any list of candidates or options |
| Open / Close Voting | Chairperson controls the election period |
| Authorize Voters | Chairperson grants voting rights per address |
| Batch Authorization | Authorize many voters in one transaction |
| Cast Vote | Authorized voters vote for one proposal |
| Delegate Vote | Transfer your voting power to another address |
| View Results | Live vote counts and current leader |
| Winner Detection | Automatically finds the winning proposal |
| Events | VoteCast, VoterAuthorized, VotingStarted, VotingEnded |

---

## 🚀 How to Run This Project

### Step 1 — Install Dependencies

```bash
cd ballot-project
npm install
```

This installs all packages and recreates `node_modules/`.

### Step 2 — Set Up Your Wallet

Generate a new Ethereum wallet using Node.js:

```bash
node -e "const {ethers} = require('ethers'); const w = ethers.Wallet.createRandom(); console.log('Address:', w.address); console.log('Private Key:', w.privateKey);"
```

This prints a wallet **Address** and **Private Key**. Save both somewhere safe.

You can also import this wallet into **MetaMask**:
- Open MetaMask → Add Account → Import Account → paste the Private Key

### Step 3 — Get Free Sepolia Test ETH

Go to the **Google Cloud Faucet** (no login needed):

👉 https://cloud.google.com/application/web3/faucet/ethereum/sepolia

Paste your wallet address → click **"Send ETH"** → wait ~1 minute.

Verify it arrived at:
```
https://sepolia.etherscan.io/address/YOUR_WALLET_ADDRESS
```

### Step 4 — Configure Environment Variables

```bash
cp .env.example .env
```

Open `.env` and fill in your values:

```env
# Your wallet private key (remove the 0x prefix)
PRIVATE_KEY=your64characterprivatekeyhere

# Free RPC URL from https://dashboard.alchemy.com
# Create App → Ethereum → Sepolia → copy the HTTPS URL
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY

# Free API key from https://etherscan.io/myapikey (optional, for verification)
ETHERSCAN_API_KEY=your_etherscan_key_here

# Paste your deployed contract address here after deploying
CONTRACT_ADDRESS=0xYourDeployedContractAddress
```

> ⚠️ Never commit your `.env` file to git. It is already listed in `.gitignore`.

### Step 5 — Compile & Test

```bash
# Compile the Solidity contract (recreates artifacts/ and typechain-types/)
npx hardhat compile

# Run all 26 tests on the local Hardhat network
npx hardhat test
```

All 26 tests should pass in a few seconds with no ETH required.

### Step 6 — Deploy to Sepolia

```bash
npm run deploy:sepolia
```

You will see output like:

```
🗳️  Deploying Ballot to: sepolia
📋 Deployer (Chairperson): 0xYourAddress
💰 Balance: 0.5 ETH
📜 Proposals: Library, Park, Sports Complex
✅ Contract deployed at: 0xYourContractAddress
🔗 Tx hash: 0x...
🔍 View on Etherscan: https://sepolia.etherscan.io/address/0x...
```

Copy the deployed contract address and update `CONTRACT_ADDRESS` in your `.env`.

---

## 🗳️ How to Vote (Interactive CLI)

Run the interactive voting menu:

```bash
npm run vote
```

This opens a terminal menu:

```
╔══════════════════════════════════════════╗
║        🗳️  BLOCKCHAIN VOTING SYSTEM      ║
╚══════════════════════════════════════════╝

  1 — Open Voting        (Chairperson only)
  2 — Authorize a Voter  (Chairperson only)
  3 — Cast a Vote
  4 — Delegate Vote
  5 — View Results
  6 — Close Voting       (Chairperson only)
  7 — Exit
```

### Typical Voting Flow

```
1 → Open Voting
2 → Authorize a voter address
3 → Cast vote (choose Library / Park / Sports Complex)
5 → View live results with vote percentages
6 → Close voting and declare winner
```

---

## 🔍 Verifying Transactions on Etherscan

Every on-chain action (deploy, authorize, vote, close) creates a real blockchain transaction you can inspect.

View your contract at:
```
https://sepolia.etherscan.io/address/YOUR_CONTRACT_ADDRESS
```

Under the **"Events"** tab you can see every vote cast, every voter authorized, and when voting opened and closed — all permanently and transparently recorded on the blockchain.

---

## 📋 All Available Commands

| Command | Description |
|---|---|
| `npm install` | Install all dependencies |
| `npx hardhat compile` | Compile Solidity + generate typechain-types |
| `npx hardhat test` | Run all 26 tests locally |
| `npm run deploy:sepolia` | Deploy contract to Sepolia testnet |
| `npm run vote` | Launch interactive voting CLI |
| `npm run interact:sepolia` | Run automated interaction script |
| `npx hardhat clean` | Delete artifacts and cache folders |

---

## 🔐 Security Notes

- Never share or commit your `.env` file or private key
- This project uses Sepolia **testnet only** — no real ETH is involved
- The chairperson address is permanently set at deployment and cannot be changed
- `.env`, `node_modules/`, `artifacts/`, and `cache/` are all excluded from git

---

## 📖 Contract Function Reference

| Function | Who Can Call | Description |
|---|---|---|
| `openVoting()` | Chairperson | Start the election |
| `closeVoting()` | Chairperson | End the election |
| `giveRightToVote(address)` | Chairperson | Authorize one voter |
| `batchGiveRightToVote(address[])` | Chairperson | Authorize many voters at once |
| `vote(uint)` | Authorized voter | Cast vote for a proposal by index |
| `delegate(address)` | Authorized voter | Transfer voting power to another address |
| `winnerName()` | Anyone | Returns the winning proposal name |
| `winningProposal()` | Anyone | Returns the index of the winning proposal |
| `getAllProposals()` | Anyone | Returns all proposal names and vote counts |
| `getProposal(uint)` | Anyone | Returns name and vote count of one proposal |
| `isAuthorized(address)` | Anyone | Check if an address can vote |
| `hasVoted(address)` | Anyone | Check if an address has already voted |
