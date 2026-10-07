const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

async function main() {
  const rpcUrl = process.env.RPC_URL || 'http://127.0.0.1:8545';
  const privateKey = process.env.PRIVATE_KEY || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'; // Account #0

  console.log(`[Blockchain Deploy] Connecting to RPC node at ${rpcUrl}...`);
  const provider = new ethers.JsonRpcProvider(rpcUrl);
  const wallet = new ethers.Wallet(privateKey, provider);
  console.log(`[Blockchain Deploy] Deployer Address: ${wallet.address}`);

  const artifactPath = path.resolve(__dirname, '../artifacts/contracts/MedicineSupplyLedger.sol/MedicineSupplyLedger.json');
  if (!fs.existsSync(artifactPath)) {
    throw new Error('Contract artifact not found. Please run "npx hardhat compile" first.');
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);

  console.log('[Blockchain Deploy] Deploying MedicineSupplyLedger smart contract...');
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log(`[Blockchain Deploy] ✓ Contract deployed at address: ${contractAddress}`);

  // Seed sample batches on-chain
  console.log('[Blockchain Deploy] Initializing genesis medicine batches on immutable ledger...');
  const seedBatches = [
    {
      barcodeValue: 'MED8901032345671',
      batchNumber: 'CAL-2026-X1',
      productName: 'Calpol 650mg Tablet',
      genericName: 'Paracetamol',
      manufacturerName: 'GSK Consumer Healthcare Ltd',
      mfgDate: '2026-01-15',
      expDate: '2028-01-15',
    },
    {
      barcodeValue: 'MED8901032345672',
      batchNumber: 'AUG-2025-M4',
      productName: 'Augmentin 625 Duo Tablet',
      genericName: 'Amoxicillin and Potassium Clavulanate',
      manufacturerName: 'GlaxoSmithKline Pharmaceuticals Ltd',
      mfgDate: '2025-06-10',
      expDate: '2027-06-10',
    },
    {
      barcodeValue: 'MED8901032345673',
      batchNumber: 'AZI-2025-A9',
      productName: 'Azithral 500mg Tablet',
      genericName: 'Azithromycin',
      manufacturerName: 'Alembic Pharmaceuticals Ltd',
      mfgDate: '2025-03-01',
      expDate: '2027-03-01',
    },
    {
      barcodeValue: 'MED8901032345674',
      batchNumber: 'PAN-2026-K2',
      productName: 'Pan 40mg Tablet',
      genericName: 'Pantoprazole Gastro-resistant',
      manufacturerName: 'Alkem Laboratories Ltd',
      mfgDate: '2026-02-01',
      expDate: '2028-02-01',
    },
    {
      barcodeValue: 'MED8901032345675',
      batchNumber: 'TEL-2024-T1',
      productName: 'Telma 40mg Tablet',
      genericName: 'Telmisartan',
      manufacturerName: 'Glenmark Pharmaceuticals Ltd',
      mfgDate: '2024-01-01',
      expDate: '2026-01-01',
    },
  ];

  for (const b of seedBatches) {
    try {
      const tx = await contract.registerBatch(b);
      await tx.wait();
      console.log(`  ✓ On-Chain Registered: ${b.productName} [Barcode: ${b.barcodeValue}]`);
    } catch (err) {
      console.log(`  - Note: ${b.barcodeValue} (${err.message})`);
    }
  }

  const deploymentData = {
    network: 'Ethereum (Hardhat Localnet / EVM)',
    chainId: 31337,
    rpcUrl,
    contractAddress,
    deployerAddress: wallet.address,
    deployedAt: new Date().toISOString(),
    abi: artifact.abi,
  };

  const backendDest = path.resolve(__dirname, '../../backend/src/blockchain/contract-deployment.json');
  const webDest = path.resolve(__dirname, '../../frontend/web/src/blockchain/contract-deployment.json');

  fs.mkdirSync(path.dirname(backendDest), { recursive: true });
  fs.mkdirSync(path.dirname(webDest), { recursive: true });

  fs.writeFileSync(backendDest, JSON.stringify(deploymentData, null, 2));
  fs.writeFileSync(webDest, JSON.stringify(deploymentData, null, 2));

  console.log('[Blockchain Deploy] ✓ Deployment artifacts synchronized to Backend and Frontend.');
  console.log(`[Blockchain Deploy] Contract: ${contractAddress}`);
}

main().catch((err) => {
  console.error('[Blockchain Deploy] Error:', err);
  process.exit(1);
});
