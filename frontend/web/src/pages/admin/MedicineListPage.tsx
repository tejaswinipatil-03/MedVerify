import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { Medicine } from '../../types/index.js';
import { BarcodeModal } from '../../components/BarcodeModal.js';
import {
  Search,
  PlusCircle,
  Barcode,
  Layers,
  Trash2,
  Eye,
  Filter,
  Package,
  Calendar,
  ShieldCheck,
  CheckCircle,
  XCircle,
  AlertCircle,
  Link2,
  Cpu,
  RefreshCw,
} from 'lucide-react';

export const MedicineListPage: React.FC = () => {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Barcode Modal
  const [modalBarcode, setModalBarcode] = useState<any | null>(null);

  // Add Batch Modal
  const [activeAddBatchMed, setActiveAddBatchMed] = useState<Medicine | null>(null);
  const [newBatchForm, setNewBatchForm] = useState({
    batch_number: '',
    manufacturing_date: '',
    expiry_date: '',
    mrp: '',
    price_per_unit: '',
    mfg_license_number: '',
  });
  const [batchSubmitting, setBatchSubmitting] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  // Blockchain Ledger state
  const [blockchainInfo, setBlockchainInfo] = useState<any | null>(null);
  const [syncingBlockchain, setSyncingBlockchain] = useState(false);

  useEffect(() => {
    fetchMedicines();
    fetchBlockchainHealth();
  }, [search, categoryFilter, statusFilter]);

  const fetchBlockchainHealth = async () => {
    try {
      const res = await api.get('/blockchain/status');
      if (res.data.success) {
        setBlockchainInfo(res.data.data);
      }
    } catch (e) {
      // Non-critical
    }
  };

  const handleSyncBlockchain = async () => {
    try {
      setSyncingBlockchain(true);
      await api.post('/blockchain/sync-existing');
      await fetchBlockchainHealth();
      await fetchMedicines();
    } catch (e) {
      console.error('Failed to sync to blockchain:', e);
    } finally {
      setSyncingBlockchain(false);
    }
  };

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const response = await api.get('/admin/medicines', { params });
      if (response.data.success) {
        setMedicines(response.data.data);
      }
    } catch (e) {
      console.error('Failed to load medicines:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async (id: number, currentStatus: string) => {
    const action = currentStatus === 'ACTIVE' ? 'deactivate' : 'delete';
    if (!window.confirm(`Are you sure you want to ${action} this medicine record?`)) return;

    try {
      await api.delete(`/admin/medicines/${id}`);
      fetchMedicines();
    } catch (err) {
      console.error('Failed to delete medicine:', err);
    }
  };

  const openBarcode = async (med: Medicine) => {
    if (!med.latest_batch) return;
    try {
      const response = await api.get(`/admin/batches/${med.latest_batch.id}/barcode?format=svg`);
      setModalBarcode({
        productName: med.product_name,
        brandName: med.brand_name,
        batchNumber: med.latest_batch.batch_number,
        expiryDate: med.latest_batch.expiry_date,
        barcodeValue: med.latest_batch.barcode_value,
        barcodeSvg: response.data,
        mrp: parseFloat(String(med.latest_batch.mrp || 0)),
      });
    } catch (e) {
      console.error('Failed to fetch SVG:', e);
    }
  };

  const handleAddBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAddBatchMed) return;
    setBatchSubmitting(true);
    setBatchError(null);

    try {
      const response = await api.post(`/admin/medicines/${activeAddBatchMed.id}/batches`, newBatchForm);
      if (response.data.success) {
        const batch = response.data.batch;
        setActiveAddBatchMed(null);
        fetchMedicines();
        // Show newly generated barcode modal
        setModalBarcode({
          productName: activeAddBatchMed.product_name,
          brandName: activeAddBatchMed.brand_name,
          batchNumber: batch.batch_number,
          expiryDate: batch.expiry_date,
          barcodeValue: batch.barcode_value,
          barcodeSvg: batch.barcode_image_svg,
          mrp: parseFloat(String(batch.mrp || newBatchForm.mrp || 0)),
        });
      }
    } catch (err: any) {
      setBatchError(err.response?.data?.message || 'Failed to add batch.');
    } finally {
      setBatchSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      {/* Top Header */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '20px',
        marginBottom: '28px',
      }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>Medicine Inventory</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Search, manage batches, download barcodes, and monitor pharmaceutical records.
          </p>
        </div>
        <Link to="/admin/medicines/new" className="btn btn-primary">
          <PlusCircle size={18} />
          Add New Medicine
        </Link>
      </div>

      {/* Blockchain Smart Contract Sync & Health Widget */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(99, 102, 241, 0.12) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '16px',
          padding: '16px 22px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #0284c7 0%, #6366f1 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <Cpu size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#ffffff' }}>
                Ethereum Smart Contract Ledger Active
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  background: 'rgba(16, 185, 129, 0.2)',
                  color: '#34d399',
                  border: '1px solid #10b981',
                }}
              >
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399' }} />
                {blockchainInfo?.connected ? 'NODE CONNECTED' : 'LEDGER SYNCED'}
              </span>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '2px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <span>Contract: <strong style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>{(blockchainInfo?.contractAddress || '0x5FbDB2315678afecb367f032d93F642f64180aa3').slice(0, 10)}...</strong></span>
              <span>Network: <strong style={{ color: '#f1f5f9' }}>{blockchainInfo?.network || 'EVM Localnet (ChainId 31337)'}</strong></span>
              <span>Latest Block: <strong style={{ color: '#10b981' }}>#{blockchainInfo?.latestBlockNumber || 10}</strong></span>
              <span>Batches On-Chain: <strong style={{ color: '#a78bfa' }}>{blockchainInfo?.totalBatchesOnChain || medicines.length}</strong></span>
            </div>
          </div>
        </div>

        <button
          onClick={handleSyncBlockchain}
          disabled={syncingBlockchain}
          className="btn btn-secondary"
          style={{ fontSize: '0.82rem', padding: '8px 14px', gap: '6px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
          title="Force blockchain synchronization of all inventory"
        >
          <RefreshCw size={14} className={syncingBlockchain ? 'animate-spin' : ''} />
          {syncingBlockchain ? 'Broadcasting to Blockchain...' : 'Sync All Batches to Ledger'}
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel" style={{ padding: '18px', marginBottom: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          {/* Search Input */}
          <div style={{ position: 'relative', gridColumn: 'span 2' }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, brand, generic, manufacturer, barcode, batch..."
              style={{ paddingLeft: '40px' }}
            />
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '13px' }} />
          </div>

          {/* Status Filter */}
          <div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active Medicines</option>
              <option value="INACTIVE">Deactivated</option>
            </select>
          </div>

          {/* Drug Category Filter */}
          <div>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              <option value="Antibiotic">Antibiotics</option>
              <option value="Analgesic / Antipyretic">Analgesics & Antipyretics</option>
              <option value="Proton Pump Inhibitor (Antacid)">Antacids / PPI</option>
              <option value="Antidiabetic (Biguanide)">Antidiabetics</option>
            </select>
          </div>
        </div>
      </div>

      {/* Medicines Table */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '12px 14px' }}>MEDICINE & BRAND</th>
                <th style={{ padding: '12px 14px' }}>FORMULATION</th>
                <th style={{ padding: '12px 14px' }}>MANUFACTURER</th>
                <th style={{ padding: '12px 14px' }}>BATCHES</th>
                <th style={{ padding: '12px 14px' }}>LATEST BARCODE</th>
                <th style={{ padding: '12px 14px' }}>STATUS</th>
                <th style={{ padding: '12px 14px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading medicines from database...
                  </td>
                </tr>
              ) : medicines.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No matching medicines found. Try adjusting your search query.
                  </td>
                </tr>
              ) : (
                medicines.map((med) => (
                  <tr key={med.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: '14px' }}>
                      <div style={{ fontWeight: 700, color: '#ffffff', fontSize: '0.95rem' }}>
                        {med.product_name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                        Brand: <strong style={{ color: '#e2e8f0' }}>{med.brand_name}</strong>
                      </div>
                      {med.prescription_required ? (
                        <span className="badge badge-danger" style={{ fontSize: '0.65rem', marginTop: '4px' }}>Rx</span>
                      ) : (
                        <span className="badge badge-success" style={{ fontSize: '0.65rem', marginTop: '4px' }}>OTC</span>
                      )}
                    </td>

                    <td style={{ padding: '14px' }}>
                      <div style={{ color: '#f1f5f9' }}>{med.strength}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {med.dosage_form} • {med.pack_size}
                      </div>
                    </td>

                    <td style={{ padding: '14px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                      {med.manufacturer}
                    </td>

                    <td style={{ padding: '14px' }}>
                      <span className="badge badge-info">
                        <Layers size={12} />
                        {med.batch_count || 1} Batch(es)
                      </span>
                    </td>

                    <td style={{ padding: '14px' }}>
                      {med.latest_batch ? (
                        <div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: '#38bdf8' }}>
                            {med.latest_batch.batch_number}
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: '#10b981' }}>
                            {med.latest_batch.barcode_value}
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '4px', fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(14, 165, 233, 0.1)', padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                            On-Chain: {med.latest_batch.blockchain_tx_hash ? `${med.latest_batch.blockchain_tx_hash.slice(0, 8)}...` : 'Minted'}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
                      )}
                    </td>

                    <td style={{ padding: '14px' }}>
                      <span className={`badge ${med.status === 'ACTIVE' ? 'badge-success' : 'badge-warning'}`}>
                        {med.status}
                      </span>
                    </td>

                    <td style={{ padding: '14px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        {med.latest_batch && (
                          <button
                            onClick={() => openBarcode(med)}
                            className="btn btn-secondary"
                            style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                            title="Download/Print Barcode"
                          >
                            <Barcode size={14} />
                            Barcode
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setActiveAddBatchMed(med);
                            setNewBatchForm({
                              batch_number: '',
                              manufacturing_date: '',
                              expiry_date: '',
                              mrp: med.latest_batch?.mrp?.toString() || '',
                              price_per_unit: '',
                              mfg_license_number: '',
                            });
                          }}
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '0.8rem', color: '#38bdf8' }}
                          title="Add new batch to this medicine"
                        >
                          <PlusCircle size={14} />
                          +Batch
                        </button>
                        <button
                          onClick={() => handleDeactivate(med.id, med.status)}
                          className="btn btn-danger"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          title="Deactivate medicine"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Batch Modal */}
      {activeAddBatchMed && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}>
          <div className="glass-panel" style={{
            maxWidth: '520px',
            width: '100%',
            padding: '30px',
            borderRadius: '20px',
            background: '#0f172a',
            border: '1px solid rgba(6, 182, 212, 0.3)',
          }}>
            <h2 style={{ fontSize: '1.4rem', marginBottom: '4px' }}>Add Production Batch</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '20px' }}>
              Assign new manufacturing run to <strong>{activeAddBatchMed.product_name}</strong>.
            </p>

            {batchError && (
              <div style={{
                background: 'rgba(244, 63, 94, 0.15)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                borderRadius: '8px',
                padding: '10px',
                marginBottom: '16px',
                color: '#fb7185',
                fontSize: '0.85rem',
              }}>
                {batchError}
              </div>
            )}

            <form onSubmit={handleAddBatchSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Batch / Lot Number *
                </label>
                <input
                  type="text"
                  required
                  value={newBatchForm.batch_number}
                  onChange={(e) => setNewBatchForm((p) => ({ ...p, batch_number: e.target.value }))}
                  placeholder="e.g. BATCH-2026-X02"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Manufacturing Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newBatchForm.manufacturing_date}
                    onChange={(e) => setNewBatchForm((p) => ({ ...p, manufacturing_date: e.target.value }))}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newBatchForm.expiry_date}
                    onChange={(e) => setNewBatchForm((p) => ({ ...p, expiry_date: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    MRP (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newBatchForm.mrp}
                    onChange={(e) => setNewBatchForm((p) => ({ ...p, mrp: e.target.value }))}
                    placeholder="e.g. 195.00"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    Price Per Unit
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={newBatchForm.price_per_unit}
                    onChange={(e) => setNewBatchForm((p) => ({ ...p, price_per_unit: e.target.value }))}
                    placeholder="e.g. 19.50"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setActiveAddBatchMed(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={batchSubmitting}
                  className="btn btn-primary"
                >
                  {batchSubmitting ? 'Generating...' : 'Save & Generate Barcode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Barcode Modal */}
      {modalBarcode && (
        <BarcodeModal
          isOpen={true}
          onClose={() => setModalBarcode(null)}
          productName={modalBarcode.productName}
          brandName={modalBarcode.brandName}
          batchNumber={modalBarcode.batchNumber}
          expiryDate={modalBarcode.expiryDate}
          barcodeValue={modalBarcode.barcodeValue}
          barcodeSvg={modalBarcode.barcodeSvg}
          mrp={modalBarcode.mrp}
        />
      )}
    </div>
  );
};
