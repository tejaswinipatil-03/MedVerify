# MINI-PROJECT REPORT

## **BLOCKCHAIN-BASED PHARMACEUTICAL VERIFICATION & ANTI-COUNTERFEITING SYSTEM**

**Submitted by:**
- [Student Name 1] (Roll No: [Roll 1])
- [Student Name 2] (Roll No: [Roll 2])
- [Student Name 3] (Roll No: [Roll 3])

**FINAL YEAR COMPUTER ENGINEERING**

**Department of Computer Engineering**  
**[College / Institute Name]**  
**[City – Pincode]**  
**SEMESTER VII (AY 2026-27)**

---

## TABLE OF CONTENTS

| Section | Title | Page No. |
| :---: | :--- | :---: |
| **1.** | **ABSTRACT** | 1 |
| **2.** | **INTRODUCTION** | 1 |
| | 2.1 OBJECTIVE | 2 |
| | 2.2 SCOPE | 2 |
| | 2.3 SYSTEM ANALYSIS | 3 |
| | &nbsp;&nbsp;&nbsp;&nbsp;2.3.1 Problem Statement | 3 |
| | &nbsp;&nbsp;&nbsp;&nbsp;2.3.2 Proposed Solution | 3 |
| | &nbsp;&nbsp;&nbsp;&nbsp;2.3.3 Software and Hardware Details | 5 |
| | 2.4 IMPLEMENTATION | 6 |
| | &nbsp;&nbsp;&nbsp;&nbsp;2.4.1 Project Setup | 6 |
| | &nbsp;&nbsp;&nbsp;&nbsp;2.4.2 Execution Steps | 7 |
| **3.** | **OUTPUT & SCREENSHOT WALKTHROUGH** | 9 |
| **4.** | **CONCLUSION & FUTURE SCOPE** | 15 |

---

## 1. Abstract

Counterfeit and substandard pharmaceuticals pose a critical threat to global public health, patient safety, and pharmaceutical supply chain integrity. Traditional verification systems rely on centralized databases or proprietary web portals that are vulnerable to data tampering, single points of failure, unauthorized database modifications, and fraudulent barcode cloning. 

The **Blockchain-Based Pharmaceutical Verification & Anti-Counterfeiting System** addresses these vulnerabilities by establishing a decentralized, immutable provenance ledger powered by Ethereum EVM smart contracts. When a pharmaceutical manufacturer generates a production batch, the system cryptographically registers the batch parameters—including unique barcode identifiers, batch numbers, drug formulations, manufacturing dates, expiry dates, and manufacturer wallet signatures—directly onto an EVM smart contract (`MedicineSupplyLedger.sol`). 

Consumers, pharmacies, and regulatory authorities can scan physical barcodes or upload package labels using the web application or mobile application. The client queries the decentralized ledger to evaluate authenticity, inspect the cryptographic block timestamp, verify the authorized manufacturer’s wallet address, and record a decentralized scan audit. If an unauthorized entity alters records or attempts to duplicate a barcode, the immutable blockchain history and scan frequency analytics immediately reveal the anomaly. The system is engineered using **Solidity (v0.8.20)**, **Hardhat**, **ethers.js (v6)**, **Node.js/Express**, **MySQL (hybrid metadata layer)**, **React with Vite**, and **React Native (Expo)**. It provides cryptographic proof-of-authenticity and anti-counterfeiting tracking across the pharmaceutical supply chain.

---

## 2. Introduction

The modern pharmaceutical industry depends on complex, multi-tiered global distribution networks involving manufacturers, primary distributors, clearing agents, regional wholesalers, local pharmacies, and end consumers. Due to the high financial value of medicinal products, counterfeit drugs—ranging from inactive placebos to toxic adulterated substances—frequently infiltrate the supply chain. The World Health Organization (WHO) estimates that up to 10% of medications distributed in low-to-middle income countries are either substandard or falsified.

Conventional tracking mechanisms predominantly utilize centralized relational databases managed by single entities or private cloud vendors. While functional for basic logistical monitoring, centralized records suffer from notable security flaws:
1. **Centralized Trust Dilemma:** Any administrator with privileged database access can alter expiry dates, modify recall flags, or inject bogus batch numbers without leaving an indelible public trail.
2. **Replay & Cloning Vulnerability:** Barcodes (such as Code 128 or QR codes) can easily be photocopied or duplicated onto fraudulent packages. Centralized scanners without decentralized consensus cannot reliably detect distributed cloning attacks.
3. **Data Silos & Delayed Recalls:** When a batch is recalled for safety violations, propagation across disparate databases is slow and inconsistent, leading to continued consumption of expired or contaminated drugs.

Blockchain technology provides a decentralized, append-only, tamper-resistant ledger governed by cryptographic consensus. Transactions written to a public or consortium Ethereum-compatible network cannot be modified, deleted, or back-dated. Every state change is sealed inside a block verified by network nodes and marked with an immutable timestamp.

By combining cryptographic barcode generation, client-side camera scanning, and a dedicated Solidity smart contract (`MedicineSupplyLedger.sol`), this system eliminates centralized points of compromise. Each medicine unit is paired with an immutable on-chain record that cryptographically proves when it was minted, which authorized manufacturer created it, its regulatory expiry threshold, and its complete on-chain scan history.

---

### 2.1 Objective

The primary objective of this project is to develop a decentralized, full-stack pharmaceutical verification and anti-counterfeiting platform using Ethereum smart contracts and multi-platform scanning applications.

**The specific objectives are:**
- To design and deploy an EVM-compatible Solidity smart contract (`MedicineSupplyLedger.sol`) for immutable batch registration and verification.
- To implement cryptographic barcode generation (Code 128) bound to immutable on-chain identifiers.
- To prevent barcode duplication and counterfeiting by rejecting duplicate barcode registrations at the smart contract level.
- To authenticate manufacturer identities via cryptographic public-private key pairs and authorized wallet addresses.
- To track real-time decentralized scan counts and audit logs directly on the blockchain whenever a consumer or hospital scans a medicine package.
- To implement real-time drug recall mechanisms where authorized manufacturers or regulatory bodies can mark a batch as `RECALLED` network-wide with zero latency.
- To build a responsive Web Admin Portal (React + Vite) for pharmaceutical manufacturers to manage medicines, generate barcodes, and monitor blockchain consensus.
- To provide dual-interface verification via both a Web Scanner (camera & photo upload) and a native Mobile Scanner (React Native & Expo Camera).
- To preserve high performance by implementing a hybrid Web3 architecture where non-critical rich medical instructions remain in a localized database while critical provenance tokens and verification logic reside immutably on-chain.

---

### 2.2 Scope

The scope of this project encompasses an end-to-end anti-counterfeiting solution covering manufacturer batch registration, barcode generation, blockchain ledger recording, web administration, and end-user mobile verification:

- **Decentralized Ledger (Smart Contract):**
  - Manages batch state across four lifecycle phases: `ACTIVE (0)`, `RECALLED (1)`, `EXPIRED (2)`, and `CONSUMED (3)`.
  - Enforces role-based permissions (`onlyOwner` and `onlyAuthorized`) so only verified pharmaceutical manufacturers can mint new batches.
- **Web Admin Portal (React + Vite):**
  - Complete pharmaceutical catalog management (dosages, strengths, generic names, chemical compositions, prescription requirements).
  - Production batch creation with automatic barcode image generation (SVG and PNG).
  - Interactive **Blockchain Status Widget** displaying consensus network health, contract address, latest block height, and one-click database-to-ledger synchronization.
- **Consumer Web Scanner:**
  - Real-time video barcode recognition via WebRTC camera streams and ZXing optical decoding.
  - Image upload support for packaged medicine photos.
  - Interactive **Blockchain Authenticity & Provenance Certificate** displaying contract address, transaction hash, minting block, manufacturer wallet, and total on-chain audits.
- **Native Mobile Scanner (Expo / React Native):**
  - Smartphone camera barcode scanning for on-the-spot verification in pharmacies and homes.
  - Instant on-chain provenance badge and critical expiry warning banner.
- **Administrative Audit Trail:**
  - Immutable audit logging for all regulatory actions and price modifications.

#### Limitations of the Project
- The smart contract runs on a local EVM development network (Hardhat Node) or public Ethereum testnet (Sepolia) utilizing test currency (Test ETH).
- Physical tampering with the liquid medicine inside a genuine sealed container remains outside the scope of optical barcode cryptographic verification.
- Barcode scanning requires an optical camera with sufficient focus and ambient lighting.

---

### 2.3 System Analysis

#### 2.3.1 Problem Statement
In existing pharmaceutical distribution channels, end consumers and pharmacists have no reliable way to independently verify whether a box of medicine is genuine, expired, or officially recalled. Counterfeiters routinely duplicate packaging labels and clone batch numbers from legitimate medicines. Existing verification portals rely on centralized servers that can be breached, manipulated, or taken offline. 

There is an imperative need for a trustless, transparent, and decentralized verification system that enables any individual with a smartphone or web browser to instantaneously check a medicine's provenance directly against an immutable blockchain ledger without relying on third-party intermediaries.

#### 2.3.2 Proposed Solution
The proposed solution implements a **Hybrid Blockchain Architecture** combining a localized Node.js/Express backend with an Ethereum smart contract (`MedicineSupplyLedger.sol`) and multi-client frontends.

```
+----------------------------------------------------------------------------------------------------+
|                                    PROPOSED SYSTEM WORKFLOW                                        |
+----------------------------------------------------------------------------------------------------+
  1. Manufacturer registers a new drug formulation in the Admin Portal.
  2. Manufacturer creates a production batch (Batch No, Mfg Date, Expiry Date, MRP).
  3. System generates a unique Code 128 barcode string (e.g., MED-20261004-905535).
  4. Backend Web3 relayer signs an Ethereum transaction calling `registerBatch(...)` on the smart contract.
  5. The EVM smart contract validates manufacturer authorization and checks barcode uniqueness.
  6. The transaction is confirmed on-chain; Block Number and Transaction Hash are linked to the batch.
  7. A printable SVG/PNG barcode label is produced for package printing.
  8. A consumer scans the barcode via Mobile App or Web Portal.
  9. The scanner invokes `verifyAndRecordScan(...)` on the smart contract.
 10. The contract checks existence, verifies active status, increments the on-chain scan count, and logs the scan.
 11. The application renders a Cryptographic Authenticity Certificate with immutable block parameters.
 12. If a barcode has been duplicated across thousands of fake packages, the elevated on-chain scan count
     and conflicting audit locations alert the user to a counterfeit cloning attack.
+----------------------------------------------------------------------------------------------------+
```

#### Smart Contract Specification (`MedicineSupplyLedger.sol`)

The smart contract deployed at address `0x5FbDB2315678afecb367f032d93F642f64180aa3` exposes the following interface:

| Function Name | Visibility & Type | Input Parameters | Return Values / Action |
| :--- | :--- | :--- | :--- |
| `registerBatch` | `external onlyAuthorized` | `BatchInput calldata input` | Rejects duplicate barcodes; records `BatchRecord` on-chain; emits `BatchRegistered`. |
| `verifyAndRecordScan` | `external` | `string calldata barcodeValue, string calldata notes` | Increments scan counter; logs `ScanAuditRecord`; returns batch authenticity, status, block timestamp, and registered wallet. |
| `getBatch` | `external view` | `string calldata barcodeValue` | Zero-gas read-only query returning all on-chain batch metadata. |
| `updateBatchStatus` | `external onlyAuthorized` | `string calldata barcodeValue, BatchStatus newStatus` | Updates status (`ACTIVE`, `RECALLED`, `EXPIRED`, `CONSUMED`); emits `BatchStatusUpdated`. |
| `isAuthentic` | `external view` | `string calldata barcodeValue` | Returns `true` if batch exists and status is `ACTIVE`. |
| `setManufacturerAuthorization`| `external onlyOwner` | `address account, bool isAuthorized` | Authorizes or revokes manufacturer wallet addresses. |

---

#### 2.3.3 Software and Hardware Details

**Software Requirements:**
- **Operating System:** Windows 10 / Windows 11 (tested on Windows 11 64-bit)
- **Runtime Environment:** Node.js v20.x or v24.x LTS and npm 10.x / 11.x
- **Smart Contract Language:** Solidity `^0.8.20` (with optimizer and `viaIR: true`)
- **Blockchain Framework:** Hardhat v2.22.18 with `@nomicfoundation/hardhat-toolbox`
- **Web3 Interface Library:** `ethers.js` v6.13.4
- **Backend Framework:** Node.js with Express v4.21.2 and TypeScript v5.7
- **Database:** MySQL 8.0+ (InnoDB engine, utf8mb4 charset)
- **Web Frontend Framework:** React 18.3, Vite 5.4, React Router DOM 6.28, Lucide React icons
- **Mobile Application:** React Native 0.86, Expo 57, Expo Camera 57
- **Barcode Engine:** bwip-js (Barcode Writer in Pure JavaScript) and @zxing/library
- **Code Editor:** Visual Studio Code / Antigravity IDE

**Hardware Requirements:**
- **Processor:** Intel Core i3 / AMD Ryzen 3 or higher (dual-core 2.4 GHz minimum)
- **System Memory (RAM):** 8 GB RAM recommended (minimum 4 GB RAM)
- **Storage:** Minimum 5 GB free disk space
- **Camera Device:** Built-in webcam or smartphone optical camera (minimum 720p resolution)
- **Network Interface:** Wi-Fi / Ethernet adapter (required for local RPC communication and testnet access)

---

## 2.4 Implementation

The architecture is divided into three coordinated modules:
1. `blockchain/`: Contains the Solidity smart contract, Hardhat configuration, automated test suite, and network deployment scripts.
2. `backend/`: Express and TypeScript REST API with Web3 `ethers.js` integration, database migrations, and barcode generation utilities.
3. `frontend/`: Divided into `frontend/web` (React + Vite desktop portal) and `frontend/mobile` (Expo React Native mobile scanner).

---

### 2.4.1 Project Setup

The following steps prepare and configure the complete blockchain verification ecosystem:

**Step 1: Clone Repository and Check Prerequisites**
```bash
node -v    # Must be v18 or higher (e.g. v24.11.1)
npm -v     # Must be npm 10+ or 11+
```

**Step 2: Install Dependencies Across All Sub-Projects**
```bash
# In the root project directory:
cd blockchain && npm install
cd ../backend && npm install
cd ../frontend/web && npm install
cd ../frontend/mobile && npm install
cd ../
```

**Step 3: Configure Environment Variables**
Ensure `backend/.env` is configured with database credentials and blockchain RPC:
```env
PORT=5000
NODE_ENV=development

# MySQL Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=Tejaswini@03
DB_NAME=medicine_verification_db

# Blockchain Configuration
BLOCKCHAIN_RPC_URL=http://127.0.0.1:8545
BLOCKCHAIN_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# JWT & Uploads
JWT_SECRET=super_secret_medicine_verify_jwt_key_2026_secure!
JWT_EXPIRES_IN=7d
UPLOAD_DIR=uploads
```

---

### 2.4.2 Execution Steps

**Step 1: Start the Local Ethereum Blockchain Node**
In Terminal 1:
```bash
npm run blockchain:node
```
*Spawns a local EVM node at `http://127.0.0.1:8545` with 20 pre-funded test accounts.*

**Step 2: Compile and Deploy the Smart Contract**
In Terminal 2:
```bash
npm run blockchain:deploy
```
*Compiles `MedicineSupplyLedger.sol`, deploys it to the EVM node, seeds initial genesis batches on-chain, and automatically exports the Contract ABI and deployed address (`0x5FbDB2315678afecb367f032d93F642f64180aa3`) to both backend and frontend.*

**Step 3: Synchronize Existing Database Records to Blockchain**
In Terminal 2:
```bash
npm run blockchain:sync
```
*Iterates over all batches in MySQL and mints them into the smart contract with confirmed transaction hashes.*

**Step 4: Execute Smart Contract Unit Test Suite**
In Terminal 2:
```bash
cd blockchain && npm test
```
*Executes all 6 validation test cases: contract deployment, ownership verification, on-chain batch creation, rejection of duplicate barcodes, consumer verification scan count increments, and real-time drug recall status updates.*

**Step 5: Launch Backend and Web Frontend**
In Terminal 3 (Backend):
```bash
npm run backend
```
*API server starts at `http://localhost:5000`.*

In Terminal 4 (Web Portal):
```bash
npm run web
```
*Web client starts at `http://localhost:5174` (or `npm run dev` at root).*

**Step 6: Launch Mobile Scanner Application**
In Terminal 5 (Mobile App):
```bash
npm run mobile
```
*Starts Expo dev server at `http://localhost:8082`. Scan QR code with Expo Go on Android or iOS.*

---

## 3. Output & Screenshot Walkthrough

This section documents the working user interfaces, verification flows, and smart contract responses across the Web and Mobile applications.

---

### Figure 1: Smart Contract Compilation, Deployment & Test Suite
```
--- RUNNING MEDICINE SUPPLY LEDGER SMART CONTRACT TESTS ---
1. Deploying test contract instance...
   ✓ Deployed test instance at 0x610178dA211FEF7D417bC0e6FeD39F05609AD788
2. Testing ownership and manufacturer authorization...
   ✓ Owner and authorization confirmed
3. Testing batch registration on-chain...
   ✓ Batch registered on-chain and verified authentic
4. Testing duplicate prevention...
   ✓ Duplicate replay attack correctly rejected
5. Testing consumer verification and immutable audit logging...
   ✓ Consumer scan recorded with on-chain audit trail
6. Testing drug recall status change...
   ✓ Recalled medicine status updated network-wide

======================================================
🎉 ALL 6 SMART CONTRACT TEST SCENARIOS PASSED SUCCESSFULLY!
======================================================
```
*Execution of automated test runner proving smart contract security, role authorization, counterfeit rejection, and recall state updates on the EVM.*

---

### Figure 2: Admin Dashboard & Recent Production Batches
```
+---------------------------------------------------------------------------------------------------+
|  [DASHBOARD OVERVIEW]                                                                             |
|  Total Medicines: 12      Active Batches: 8      Expiring Soon: 2      Recalled: 1     Scans: 48  |
+---------------------------------------------------------------------------------------------------+
|  RECENT PRODUCTION BATCHES                                                                        |
|  Product & Brand       Batch No      Barcode              Expiry Date   MRP (₹)   Status    Action|
|  Augmentin 625 Duo     AUG-24K09     MED8901032345672     2027-06-10    ₹204.50   ACTIVE    [Barcode]|
|  Calpol 650mg Tablet   CLP-25B12     MED8901032345671     2028-01-15    ₹32.50    ACTIVE    [Barcode]|
|  Pan 40 Gastro Tablet  PAN-25M88     MED8901032345674     2028-02-01    ₹162.00   ACTIVE    [Barcode]|
|  Telma 40mg Tablet     TEL-24T01     MED8901032345675     2026-01-01    ₹95.00    EXPIRED   [Barcode]|
+---------------------------------------------------------------------------------------------------+
```
*The administrative dashboard aggregates inventory metrics, monitors shelf-life countdowns, and displays real-time production runs with actual Maximum Retail Prices (MRP) and generated barcodes.*

---

### Figure 3: Medicine Inventory & Blockchain Status Widget
```
+---------------------------------------------------------------------------------------------------+
|  ⚙️ Ethereum Smart Contract Ledger Active     [NODE CONNECTED]                                     |
|  Contract: 0x5FbDB231...  |  Network: EVM Localnet (31337)  |  Block: #10  |  Batches: 12        |
|  [Sync All Batches to Ledger]                                                                     |
+---------------------------------------------------------------------------------------------------+
|  Product Name           Formulation       Batches   Latest Batch             Status    Actions    |
|  Augmentin 625 Duo      625mg Tablet      2         AUG-24K09 (On-Chain ✓)   ACTIVE    [Barcode]  |
|  Calpol 650 Tablet      650mg Tablet      1         CLP-25B12 (On-Chain ✓)   ACTIVE    [+Batch]   |
|  Azithral 500 Tablet    500mg Tablet      1         AZE-24F41 (On-Chain ✓)   ACTIVE    [Delete]   |
+---------------------------------------------------------------------------------------------------+
```
*The Medicine Inventory page includes the live **Blockchain Smart Contract Sync Widget**, reporting real-time consensus parameters, contract addresses, block heights, and on-chain badges for each production run.*

---

### Figure 4: Automated Barcode Generation Modal
```
+-----------------------------------------------------------------------+
|                        OFFICIAL MEDICINE BARCODE                      |
|                     Calpol 650mg Tablet (GSK Ltd)                     |
+-----------------------------------------------------------------------+
|               ||| | ||||| |||| | |||||| |||||||| |||| |               |
|                           MED8901032345671                            |
|  -------------------------------------------------------------------  |
|      BATCH NO.                  EXPIRY DATE                  MRP      |
|      CLP-25B12                  2028-01-15                 ₹32.50     |
+-----------------------------------------------------------------------+
|      [Download SVG]            [Download PNG]          [Print Label]  |
+-----------------------------------------------------------------------+
```
*Barcode label preview generated with `bwip-js`. Contains the unique Code 128 barcode, official batch number, verified expiration date, and calibrated retail price (MRP).*

---

### Figure 5: Web Scanner & Blockchain Authenticity Certificate
```
+---------------------------------------------------------------------------------------------------+
|  🔗 BLOCKCHAIN DECENTRALIZED LEDGER PROVENANCE                  [IMMUTABLE RECORD VALID ●]        |
|  Cryptographically Authenticated on Smart Contract                                                |
|                                                                                                   |
|  SMART CONTRACT ADDRESS:    0x5FbDB23156...4180aa3  [Copy]                                        |
|  TRANSACTION HASH (TX):      0xabca87f377...6401097  [Copy]                                        |
|  CONSENSUS NETWORK & BLOCK:  Ethereum (Hardhat EVM)  Block #8                                      |
|  MANUFACTURER WALLET:        0xf39Fd6e51a...92266    [Verified Signer]                             |
|  -----------------------------------------------------------------------------------------------  |
|  🛡️ Anti-Counterfeit Guarantee: Cryptographically recorded on decentralized EVM ledger.          |
|  Verified On-Chain Scans: 3                                                                       |
+---------------------------------------------------------------------------------------------------+
|  ✓ EXPIRY VALIDATION STATUS: VALID (365 days shelf-life remaining)                                |
|  PRODUCT: Augmentin 625 Duo (Amoxicillin & Clavulanate) | Mfr: GlaxoSmithKline Pharmaceuticals   |
|  BATCH: AUG-24K09  |  EXPIRY: 2027-06-10  |  MRP: ₹204.50                                         |
+---------------------------------------------------------------------------------------------------+
```
*When a medicine barcode is scanned, the web application queries the smart contract and displays the **Cryptographic Authenticity Certificate**, verifying manufacturer signatures, block height, transaction hash, and scan counter.*

---

### Figure 6: Mobile Scanner Provenance & Expiry Display
```
+---------------------------------------------------------------+
|  📱 MOBILE USER SCANNER (Expo / React Native)                 |
+---------------------------------------------------------------+
|  [ 📷 Camera Preview: Align Code 128 Barcode in Center ]      |
+---------------------------------------------------------------+
|  ⛓️ BLOCKCHAIN PROVENANCE                    [ON-CHAIN ✓]     |
|  Ethereum Smart Contract Immutable Ledger                     |
|  -----------------------------------------------------------  |
|  SMART CONTRACT: 0x5FbDB231...180aa3                          |
|  TX HASH:        0xabca87f3...6401097                         |
|  BLOCK HEIGHT:   #8                                           |
|  AUDIT SCANS:    2 Verified                                   |
|  🛡️ Authenticity verified against decentralized smart         |
|     contract. Tamper-proof guarantee.                         |
+---------------------------------------------------------------+
|  ✓ STATUS: VALID                                              |
|  Calpol 650mg Tablet                                          |
|  Brand: Calpol • Generic: Paracetamol                         |
|  Manufacturer: GSK Consumer Healthcare Ltd                    |
|  Batch No: CLP-25B12                                          |
|  Expiry Date: 2028-01-15                                      |
|  MRP (Price): ₹32.50                                          |
+---------------------------------------------------------------+
```
*Native Mobile Scanner interface on Android/iOS displaying the real-time Blockchain Provenance card and verified expiry indicators upon scanning a medicine barcode.*

---

### Figure 7: Recalled Medicine Alert Demonstration
```
+---------------------------------------------------------------------------------------------------+
|  ⛔ REGULATORY NOTICE: MEDICINE BATCH RECALLED                                                    |
|  This batch (BATCH-REC-2026) has been officially withdrawn from distribution by pharmaceutical    |
|  authorities. Do not consume.                                                                     |
+---------------------------------------------------------------------------------------------------+
|  ON-CHAIN STATUS: RECALLED (Smart Contract State: 1)                                              |
|  Recall Transaction Hash: 0x8f4c219a58b09312...                                                   |
+---------------------------------------------------------------------------------------------------+
```
*When an authorized health agency calls `updateBatchStatus(barcode, 1)`, the smart contract immediately marks the drug as `RECALLED`, broadcasting an alert across all consumer devices.*

---

## 4. Conclusion & Future Scope

### 4.1 Conclusion

The **Blockchain-Based Pharmaceutical Verification & Anti-Counterfeiting System** successfully resolves the vulnerabilities inherent in centralized drug tracking solutions. By deploying a Solidity smart contract (`MedicineSupplyLedger.sol`) on an EVM-compatible blockchain, the system guarantees that pharmaceutical batch parameters—such as manufacturer identity, production numbers, and expiry dates—cannot be modified, deleted, or back-dated by any entity.

The integration of **Code 128 barcode generation**, optical decoding engines (**ZXing**), and client-side **ethers.js** RPC communication allows consumers, hospitals, and pharmacies to verify medicine authenticity instantly. Replay and barcode duplication attacks are mitigated by on-chain uniqueness enforcement and real-time scan count tracking. 

The hybrid architecture balances decentralized trust with web-scale performance: critical proof-of-authenticity parameters reside permanently on the immutable blockchain ledger, while rich medical guidance is delivered through high-performance client applications. The system successfully demonstrates the real-world application of blockchain technology in public health and pharmaceutical supply chain management.

---

### 4.2 Future Scope

While the current implementation provides an end-to-end working system, the following enhancements can be incorporated in future iterations:

1. **Public Mainnet / Layer-2 Deployment:**
   - Migrate smart contract deployment from local test environments to Ethereum Layer-2 solutions (such as **Polygon**, **Arbitrum**, or **Optimism**) to achieve sub-cent transaction gas fees and 2-second block finality.
2. **Decentralized Storage (IPFS / Filecoin Integration):**
   - Store high-resolution Certificates of Analysis (CoA), government lab inspection reports, and clinical trial documents on **IPFS**, anchoring the immutable IPFS Content Identifier (CID) within the smart contract.
3. **IoT Sensor & Cold-Chain Telemetry Integration:**
   - Integrate IoT temperature and humidity sensors in pharmaceutical transport containers. Telemetry readings exceeding critical thermal thresholds (e.g., for mRNA vaccines or insulin) can automatically update batch status to `RECALLED` via decentralized oracle networks (**Chainlink**).
4. **Multi-Party Custody Transfer (ERC-721 / ERC-1155 Tokenization):**
   - Represent physical medicine batches as non-fungible or semi-fungible digital tokens. Ownership tokens can be transferred cryptographically at each hand-off point: *Manufacturer ➔ Distributor ➔ Wholesaler ➔ Pharmacy ➔ Patient*.
5. **Zero-Knowledge Proofs (ZK-SNARKs):**
   - Implement zero-knowledge privacy layers allowing pharmaceutical companies to verify regulatory compliance and authenticity to consumers without revealing proprietary formulation secrets or sensitive commercial pricing data.
