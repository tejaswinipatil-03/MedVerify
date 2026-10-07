# ⛓️ Decentralized Medicine Verification System (Blockchain DApp)

A full-stack, enterprise-grade **Blockchain Technology project** designed to eliminate counterfeit drugs in the pharmaceutical supply chain using Ethereum EVM smart contracts, cryptographic barcode hashing, and decentralized immutable ledger storage.

---

## 🏛️ Architecture Overview

```
                                    +----------------------------------+
                                    |     Ethereum EVM Blockchain      |
                                    |    (MedicineSupplyLedger.sol)    |
                                    +-----------------+----------------+
                                                      ^
                                                      | RPC (Web3 / ethers.js)
                                                      v
  +--------------------------+          +-------------+------------+          +--------------------------+
  |    React Web Portal      | <------> |  Node.js / Express API   | <------> |     Expo Mobile App      |
  |  (Manufacturer / Admin)  |   HTTP   |   (Blockchain Relayer)   |   HTTP   |   (Consumer QR Scanner)  |
  +--------------------------+          +-------------+------------+          +--------------------------+
               |                                      |                                     |
               v                                      v                                     v
       - Add Medicine Batch                   - Signs Transactions                  - Instant Scan Lookup
       - Mint to Smart Contract               - Auto-Sync to On-Chain Ledger        - On-Chain Proof Display
       - Download Signed Barcode              - Cryptographic Proof API             - Tamper-Proof Check
```

---

## 🛡️ Smart Contract Specification (`MedicineSupplyLedger.sol`)

- **Network**: EVM Compatible (Localhost Hardhat Node / Ethereum Sepolia / Polygon Amoy)
- **Contract Address**: `0x5FbDB2315678afecb367f032d93F642f64180aa3` (Localnet)
- **Solidity Version**: `^0.8.20`
- **Compiler Optimizations**: Enabled (`viaIR: true`, 200 runs)

### Data Structures & State
- `BatchRecord`:
  - `barcodeValue`: Unique cryptographic identifier for each unit/carton.
  - `batchNumber`: Manufacturing run identifier.
  - `productName` & `genericName`: Drug identity parameters.
  - `manufacturerName` & `registeredBy`: Address of authorized manufacturer wallet.
  - `mfgDate` & `expDate`: Permanent shelf-life parameters.
  - `blockTimestamp`: Network consensus block timestamp (immune to local time manipulation).
  - `status`: `ACTIVE (0)`, `RECALLED (1)`, `EXPIRED (2)`, `CONSUMED (3)`.
  - `scanCount`: Counter incremented upon each decentralized audit verification.

### Core Smart Contract Methods
1. `registerBatch(BatchInput calldata input)`:
   - Validates that caller is an authorized manufacturer or deployer.
   - Enforces unique barcode constraint to prevent replay attacks and duplicate counterfeits.
   - Emits `BatchRegistered` event.
2. `verifyAndRecordScan(string calldata barcodeValue, string calldata notes)`:
   - Queries batch existence and authenticity on-chain.
   - Increments scan audit count and records caller address + timestamp in `scanHistory`.
   - Emits `BatchScanned` event.
3. `updateBatchStatus(string calldata barcodeValue, BatchStatus newStatus)`:
   - Allows authorized regulatory or manufacturer wallets to recall a batch network-wide.
   - Emits `BatchStatusUpdated` event.
4. `getBatch(string calldata barcodeValue)`:
   - Zero-gas view function for fast verification.
5. `isAuthentic(string calldata barcodeValue)`:
   - Returns true if batch exists and status is `ACTIVE`.

---

## 🚀 How to Run the Blockchain Environment

### 1. Start the Local Ethereum Blockchain Node
In the project root, open a terminal and run:
```bash
npm run blockchain:node
```
*Spawns a local EVM node at `http://127.0.0.1:8545` with 20 pre-funded test accounts.*

### 2. Compile & Deploy the Smart Contract
In another terminal, run:
```bash
npm run blockchain:deploy
```
*Deploys `MedicineSupplyLedger.sol`, registers genesis batches, and automatically exports ABI & Contract Address to Backend and Web Frontend.*

### 3. Sync Existing Database Batches to Blockchain
```bash
npm run blockchain:sync
```
*Mints all existing inventory from the database directly into the smart contract.*

### 4. Start Backend & Frontends
```bash
npm run backend       # Runs API at http://localhost:5000
npm run web           # Runs React Admin Portal at http://localhost:5174
npm run mobile        # Runs Expo Mobile Scanner at http://localhost:8082
```

---

## 🎓 Viva & Project Presentation Defense Points

When explaining why this project is a genuine **Blockchain Project**:

1. **Why Blockchain is necessary for Medicine Verification**:
   - Centralized databases can be tampered with by rogue employees, hackers, or corrupt administrators.
   - A Blockchain ledger is **immutable**; once a pharmaceutical batch is registered with its hash, the manufacturer, manufacturing date, and expiry date cannot be altered or forged.
2. **Anti-Counterfeit Protection**:
   - Each barcode is cryptographically mapped to an on-chain record.
   - If a counterfeiter clones a valid barcode onto 10,000 fake boxes, the `on_chain_scan_count` and audit history immediately alert consumers that the item has already been scanned multiple times elsewhere.
3. **Transparent Drug Recalls**:
   - When a manufacturer updates a batch status to `RECALLED` on the smart contract, every pharmacy, consumer, and hospital instantly sees the status change in real time, preventing accidental consumption.
4. **Key Web3 Technologies Used**:
   - **Solidity (v0.8.20)**: Smart contract logic.
   - **Hardhat**: Development network, deployment, and testing framework.
   - **Ethers.js (v6)**: RPC communication, cryptographic key signing, and smart contract event handling.
