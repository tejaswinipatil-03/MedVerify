const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');

async function runTestSuite() {
  console.log('--- RUNNING MEDICINE SUPPLY LEDGER SMART CONTRACT TESTS ---');
  const rpcUrl = process.env.RPC_URL || 'http://127.0.0.1:8545';
  const provider = new ethers.JsonRpcProvider(rpcUrl);

  const deployerPrivateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'; // Account #0
  const consumerPrivateKey = '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d'; // Account #1

  const deployer = new ethers.Wallet(deployerPrivateKey, provider);
  const consumer = new ethers.Wallet(consumerPrivateKey, provider);

  const artifactPath = path.resolve(__dirname, '../artifacts/contracts/MedicineSupplyLedger.sol/MedicineSupplyLedger.json');
  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));

  console.log('1. Deploying test contract instance...');
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, deployer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();
  console.log(`   ✓ Deployed test instance at ${contractAddress}`);

  console.log('2. Testing ownership and manufacturer authorization...');
  const owner = await contract.owner();
  assert.strictEqual(owner, deployer.address, 'Owner should match deployer');
  const isDeployerAuth = await contract.authorizedManufacturers(deployer.address);
  assert.strictEqual(isDeployerAuth, true, 'Deployer must be authorized manufacturer');
  console.log('   ✓ Owner and authorization confirmed');

  console.log('3. Testing batch registration on-chain...');
  const testBarcode = `MED-TEST-${Date.now()}`;
  const regTx = await contract.registerBatch({
    barcodeValue: testBarcode,
    batchNumber: 'BATCH-T101',
    productName: 'Amoxicillin 500mg',
    genericName: 'Amoxicillin Trihydrate',
    manufacturerName: 'Sun Pharma Ltd',
    mfgDate: '2026-02-01',
    expDate: '2028-02-01',
  });
  await regTx.wait();

  const isAuth = await contract.isAuthentic(testBarcode);
  assert.strictEqual(isAuth, true, 'Registered batch must be authentic');
  console.log('   ✓ Batch registered on-chain and verified authentic');

  console.log('4. Testing duplicate prevention...');
  let duplicateRejected = false;
  try {
    const dupTx = await contract.registerBatch({
      barcodeValue: testBarcode,
      batchNumber: 'BATCH-DUP',
      productName: 'Fake Drug',
      genericName: 'Fake',
      manufacturerName: 'Counterfeiter',
      mfgDate: '2026-01-01',
      expDate: '2028-01-01',
    });
    await dupTx.wait();
  } catch (err) {
    duplicateRejected = true;
  }
  assert.strictEqual(duplicateRejected, true, 'Contract must reject duplicate barcode registration');
  console.log('   ✓ Duplicate replay attack correctly rejected');

  console.log('5. Testing consumer verification and immutable audit logging...');
  const consumerContract = contract.connect(consumer);
  const scanTx = await consumerContract.verifyAndRecordScan(testBarcode, 'Consumer Pharmacy Scan');
  await scanTx.wait();

  const batchData = await contract.getBatch(testBarcode);
  assert.strictEqual(batchData.exists, true, 'Batch should exist');
  assert.strictEqual(Number(batchData.scanCount), 1, 'Scan count should be incremented to 1');
  console.log('   ✓ Consumer scan recorded with on-chain audit trail');

  console.log('6. Testing drug recall status change...');
  // Status 1 = RECALLED
  const recallTx = await contract.updateBatchStatus(testBarcode, 1);
  await recallTx.wait();

  const isStillAuth = await contract.isAuthentic(testBarcode);
  assert.strictEqual(isStillAuth, false, 'Recalled medicine must NOT be authentic');
  console.log('   ✓ Recalled medicine status updated network-wide');

  console.log('\n======================================================');
  console.log('🎉 ALL 6 SMART CONTRACT TEST SCENARIOS PASSED SUCCESSFULLY!');
  console.log('======================================================\n');
}

runTestSuite().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
