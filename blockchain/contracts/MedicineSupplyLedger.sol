// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title MedicineSupplyLedger
 * @dev Decentralized, tamper-proof registry for pharmaceutical batch verification
 *      Ensures anti-counterfeiting through immutable on-chain record keeping.
 */
contract MedicineSupplyLedger {
    enum BatchStatus {
        ACTIVE,     // 0: Valid, on shelves, safe for consumption
        RECALLED,   // 1: Recalled by manufacturer or regulatory authority
        EXPIRED,    // 2: Past expiration threshold
        CONSUMED    // 3: Dispensed or already used
    }

    struct BatchInput {
        string barcodeValue;
        string batchNumber;
        string productName;
        string genericName;
        string manufacturerName;
        string mfgDate;
        string expDate;
    }

    struct BatchRecord {
        string barcodeValue;
        string batchNumber;
        string productName;
        string genericName;
        string manufacturerName;
        string mfgDate;
        string expDate;
        address registeredBy;
        uint256 blockTimestamp;
        BatchStatus status;
        uint256 scanCount;
        bool exists;
    }

    struct ScanAuditRecord {
        address scannedBy;
        uint256 timestamp;
        string notes;
    }

    address public owner;
    uint256 public totalBatchesCount;
    string[] public allBarcodes;

    // Barcode -> BatchRecord
    mapping(string => BatchRecord) private batches;

    // Barcode -> Array of Scan Audit Records
    mapping(string => ScanAuditRecord[]) private scanHistory;

    // Authorized manufacturer/admin wallets
    mapping(address => bool) public authorizedManufacturers;

    // Events
    event BatchRegistered(
        string indexed barcodeValue,
        string batchNumber,
        string productName,
        address indexed manufacturer,
        uint256 timestamp
    );

    event BatchStatusUpdated(
        string indexed barcodeValue,
        BatchStatus newStatus,
        address indexed updatedBy,
        uint256 timestamp
    );

    event BatchScanned(
        string indexed barcodeValue,
        address indexed scannedBy,
        uint256 totalScans,
        uint256 timestamp
    );

    event ManufacturerAuthorized(address indexed account, bool isAuthorized);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only contract owner can execute this");
        _;
    }

    modifier onlyAuthorized() {
        require(
            msg.sender == owner || authorizedManufacturers[msg.sender],
            "Unauthorized manufacturer or admin"
        );
        _;
    }

    constructor() {
        owner = msg.sender;
        authorizedManufacturers[msg.sender] = true;
    }

    /**
     * @notice Authorize or revoke a manufacturer address
     */
    function setManufacturerAuthorization(address account, bool isAuthorized) external onlyOwner {
        authorizedManufacturers[account] = isAuthorized;
        emit ManufacturerAuthorized(account, isAuthorized);
    }

    /**
     * @notice Register a newly manufactured medicine batch on the blockchain
     */
    function registerBatch(BatchInput calldata input) external onlyAuthorized returns (bool) {
        require(bytes(input.barcodeValue).length > 0, "Barcode cannot be empty");
        require(!batches[input.barcodeValue].exists, "Batch with this barcode already registered on-chain");

        batches[input.barcodeValue] = BatchRecord({
            barcodeValue: input.barcodeValue,
            batchNumber: input.batchNumber,
            productName: input.productName,
            genericName: input.genericName,
            manufacturerName: input.manufacturerName,
            mfgDate: input.mfgDate,
            expDate: input.expDate,
            registeredBy: msg.sender,
            blockTimestamp: block.timestamp,
            status: BatchStatus.ACTIVE,
            scanCount: 0,
            exists: true
        });

        allBarcodes.push(input.barcodeValue);
        totalBatchesCount++;

        emit BatchRegistered(
            input.barcodeValue,
            input.batchNumber,
            input.productName,
            msg.sender,
            block.timestamp
        );

        return true;
    }

    /**
     * @notice Verify medicine authenticity and record this scan event on the immutable ledger
     */
    function verifyAndRecordScan(
        string calldata barcodeValue,
        string calldata notes
    ) external returns (
        bool authentic,
        string memory batchNumber,
        string memory productName,
        string memory manufacturerName,
        string memory expDate,
        BatchStatus status,
        uint256 registeredAt,
        uint256 scanCount,
        address registeredBy
    ) {
        BatchRecord storage record = batches[barcodeValue];

        if (!record.exists) {
            return (false, "", "", "", "", BatchStatus.ACTIVE, 0, 0, address(0));
        }

        record.scanCount += 1;

        scanHistory[barcodeValue].push(ScanAuditRecord({
            scannedBy: msg.sender,
            timestamp: block.timestamp,
            notes: notes
        }));

        emit BatchScanned(barcodeValue, msg.sender, record.scanCount, block.timestamp);

        return (
            true,
            record.batchNumber,
            record.productName,
            record.manufacturerName,
            record.expDate,
            record.status,
            record.blockTimestamp,
            record.scanCount,
            record.registeredBy
        );
    }

    /**
     * @notice Read-only batch query (zero gas cost view)
     */
    function getBatch(string calldata barcodeValue) external view returns (
        bool exists,
        string memory batchNumber,
        string memory productName,
        string memory genericName,
        string memory manufacturerName,
        string memory mfgDate,
        string memory expDate,
        address registeredBy,
        uint256 blockTimestamp,
        BatchStatus status,
        uint256 scanCount
    ) {
        BatchRecord storage b = batches[barcodeValue];
        if (!b.exists) {
            return (false, "", "", "", "", "", "", address(0), 0, BatchStatus.ACTIVE, 0);
        }
        return (
            true,
            b.batchNumber,
            b.productName,
            b.genericName,
            b.manufacturerName,
            b.mfgDate,
            b.expDate,
            b.registeredBy,
            b.blockTimestamp,
            b.status,
            b.scanCount
        );
    }

    /**
     * @notice Update batch status (e.g. recall drug batch)
     */
    function updateBatchStatus(
        string calldata barcodeValue,
        BatchStatus newStatus
    ) external onlyAuthorized returns (bool) {
        require(batches[barcodeValue].exists, "Batch not found on-chain");
        batches[barcodeValue].status = newStatus;

        emit BatchStatusUpdated(barcodeValue, newStatus, msg.sender, block.timestamp);
        return true;
    }

    /**
     * @notice Quick authenticity check
     */
    function isAuthentic(string calldata barcodeValue) external view returns (bool) {
        return batches[barcodeValue].exists && batches[barcodeValue].status == BatchStatus.ACTIVE;
    }

    /**
     * @notice Retrieve scan history count for a batch
     */
    function getScanHistoryCount(string calldata barcodeValue) external view returns (uint256) {
        return scanHistory[barcodeValue].length;
    }

    /**
     * @notice Get all registered barcodes
     */
    function getAllBarcodes() external view returns (string[] memory) {
        return allBarcodes;
    }
}
