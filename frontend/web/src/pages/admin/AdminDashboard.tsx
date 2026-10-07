import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { DashboardStats } from '../../types/index.js';
import { BarcodeModal } from '../../components/BarcodeModal.js';
import {
  Pill,
  Layers,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ScanLine,
  PlusCircle,
  ArrowRight,
  Printer,
  Barcode,
  Search,
  ClipboardList,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentBatches, setRecentBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected barcode for modal
  const [modalBarcode, setModalBarcode] = useState<any | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/admin/dashboard/stats');
      if (response.data.success) {
        setStats(response.data.stats);
        setRecentBatches(response.data.recent_batches || []);
      }
    } catch (error) {
      console.error('Failed to load dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const openBarcodeModal = async (
    batchId: number,
    batchNumber: string,
    productName: string,
    brandName: string,
    expiryDate: string,
    barcodeValue: string,
    mrp?: number | string
  ) => {
    try {
      const response = await api.get(`/admin/batches/${batchId}/barcode?format=svg`);
      setModalBarcode({
        productName,
        brandName,
        batchNumber,
        expiryDate,
        barcodeValue,
        barcodeSvg: response.data,
        mrp: parseFloat(String(mrp || 0)),
      });
    } catch (e) {
      console.error('Failed to fetch SVG:', e);
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '20px',
        marginBottom: '32px',
      }}>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>Medicine Management Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Real-time pharmaceutical inventory, batch monitoring, and automated barcode registry.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/admin/audit-logs" className="btn btn-secondary">
            <ClipboardList size={18} />
            Audit Logs
          </Link>
          <Link to="/admin/medicines" className="btn btn-secondary">
            <Search size={18} />
            Search Inventory
          </Link>
          <Link to="/admin/medicines/new" className="btn btn-primary">
            <PlusCircle size={18} />
            Add New Medicine
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: '18px',
        marginBottom: '36px',
      }}>
        {/* Total Medicines */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL MEDICINES</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <Pill size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ffffff' }}>
            {loading ? '...' : stats?.total_medicines || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Registered product formulations
          </div>
        </div>

        {/* Total Batches */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL BATCHES</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(6, 182, 212, 0.15)', color: '#06b6d4' }}>
              <Layers size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#38bdf8' }}>
            {loading ? '...' : stats?.total_batches || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Unique production runs
          </div>
        </div>

        {/* Active Batches */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>ACTIVE BATCHES</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#34d399' }}>
            {loading ? '...' : stats?.active_batches || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#10b981', marginTop: '4px' }}>
            Within valid shelf life
          </div>
        </div>

        {/* Expiring in 90 Days */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>EXPIRING SOON</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <AlertTriangle size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#fbbf24' }}>
            {loading ? '...' : stats?.expiring_soon || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#f59e0b', marginTop: '4px' }}>
            Next 90 days
          </div>
        </div>

        {/* Total Scans Logged */}
        <div className="glass-panel" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TOTAL SCANS</span>
            <div style={{ padding: '8px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}>
              <ScanLine size={20} />
            </div>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#818cf8' }}>
            {loading ? '...' : stats?.total_scans || 0}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
            Audited user verifications
          </div>
        </div>
      </div>

      {/* Recent Batches & Quick Actions Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        
        {/* Recent Batches Table */}
        <div className="glass-panel" style={{ padding: '24px', gridColumn: 'span 2' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', marginBottom: '4px' }}>Recently Registered Batches</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Latest batches added with automatic Code 128 barcode generation.
              </p>
            </div>
            <Link to="/admin/medicines" className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '0.85rem' }}>
              View All Medicines
              <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '12px 14px' }}>PRODUCT & BRAND</th>
                  <th style={{ padding: '12px 14px' }}>BATCH NO.</th>
                  <th style={{ padding: '12px 14px' }}>BARCODE</th>
                  <th style={{ padding: '12px 14px' }}>EXPIRY DATE</th>
                  <th style={{ padding: '12px 14px' }}>MRP (₹)</th>
                  <th style={{ padding: '12px 14px' }}>STATUS</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {recentBatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No batches registered yet. Click "Add New Medicine" to create the first one.
                    </td>
                  </tr>
                ) : (
                  recentBatches.map((b) => (
                    <tr key={b.batch_id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '14px' }}>
                        <div style={{ fontWeight: 600, color: '#ffffff' }}>{b.product_name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.brand_name} • {b.dosage_form}</div>
                      </td>
                      <td style={{ padding: '14px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                        {b.batch_number}
                      </td>
                      <td style={{ padding: '14px', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: '#10b981' }}>
                        {b.barcode_value}
                      </td>
                      <td style={{ padding: '14px', color: 'var(--text-secondary)' }}>
                        {b.expiry_date}
                      </td>
                      <td style={{ padding: '14px', fontWeight: 700, color: '#34d399' }}>
                        ₹{parseFloat(String(b.mrp || 0)).toFixed(2)}
                      </td>
                      <td style={{ padding: '14px' }}>
                        <span className={`badge ${b.batch_status === 'ACTIVE' ? 'badge-success' : 'badge-danger'}`}>
                          {b.batch_status}
                        </span>
                      </td>
                      <td style={{ padding: '14px', textAlign: 'right' }}>
                        <button
                          onClick={() => openBarcodeModal(b.batch_id, b.batch_number, b.product_name, b.brand_name, b.expiry_date, b.barcode_value, b.mrp)}
                          className="btn btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                        >
                          <Barcode size={14} />
                          Barcode
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Launch Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '14px' }}>Automated Barcode Standards</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: '1.5', marginBottom: '16px' }}>
              Every registered medicine is automatically provisioned with a unique <strong>Code 128</strong> barcode standard. The barcode encodes the distinct batch identifier mapped directly into the database.
            </p>
            <div style={{
              background: 'rgba(255, 255, 255, 0.02)',
              borderRadius: '12px',
              padding: '14px',
              border: '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>
                SAMPLE UNIQUE IDENTIFIER FORMAT
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', color: '#34d399', fontSize: '0.95rem' }}>
                MED-202610-XXXXXX
              </div>
            </div>
          </div>

          <div className="glass-panel" style={{ padding: '24px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(6, 182, 212, 0.05) 100%)' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '8px' }}>Test User Scanner</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '16px' }}>
              Verify how normal users scan medicines using camera stream or photo upload.
            </p>
            <Link to="/scanner" className="btn btn-primary" style={{ width: '100%' }}>
              <ScanLine size={16} />
              Open Medicine Scanner
            </Link>
          </div>
        </div>
      </div>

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
