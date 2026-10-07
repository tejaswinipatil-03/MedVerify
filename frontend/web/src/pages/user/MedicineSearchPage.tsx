import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { Medicine, MedicineBatch, VerificationResult } from '../../types/index.js';
import { MedicineDetailsCard } from '../../components/MedicineDetailsCard.js';
import {
  Search,
  Pill,
  Building2,
  Calendar,
  AlertTriangle,
  AlertOctagon,
  CheckCircle,
  Eye,
  X,
  SlidersHorizontal,
  RotateCcw,
  QrCode,
  ShieldCheck,
  Tag,
  Layers,
  FileText,
  Lock,
  ExternalLink,
} from 'lucide-react';

type SearchFieldMode = 'ALL' | 'NAME' | 'BRAND' | 'GENERIC' | 'MANUFACTURER' | 'BATCH';

export const MedicineSearchPage: React.FC = () => {
  // Search Inputs
  const [query, setQuery] = useState('');
  const [activeMode, setActiveMode] = useState<SearchFieldMode>('ALL');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Advanced Specific Fields
  const [filterName, setFilterName] = useState('');
  const [filterBrand, setFilterBrand] = useState('');
  const [filterGeneric, setFilterGeneric] = useState('');
  const [filterManufacturer, setFilterManufacturer] = useState('');
  const [filterBatch, setFilterBatch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Results & UI State
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  // Selected Medicine for Read-Only Inspection Modal
  const [inspectMedicine, setInspectMedicine] = useState<Medicine | null>(null);

  // Debounced search trigger
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchMedicines();
    }, 280);

    return () => clearTimeout(handler);
  }, [
    query,
    activeMode,
    filterName,
    filterBrand,
    filterGeneric,
    filterManufacturer,
    filterBatch,
    filterCategory,
  ]);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const params: Record<string, string | number> = {
        limit: 50,
      };

      // Handle search mode
      if (query.trim()) {
        const trimmed = query.trim();
        switch (activeMode) {
          case 'NAME':
            params.name = trimmed;
            break;
          case 'BRAND':
            params.brand = trimmed;
            break;
          case 'GENERIC':
            params.generic = trimmed;
            break;
          case 'MANUFACTURER':
            params.manufacturer = trimmed;
            break;
          case 'BATCH':
            params.batch = trimmed;
            break;
          case 'ALL':
          default:
            params.q = trimmed;
            break;
        }
      }

      // Advanced specific filters
      if (filterName.trim()) params.name = filterName.trim();
      if (filterBrand.trim()) params.brand = filterBrand.trim();
      if (filterGeneric.trim()) params.generic = filterGeneric.trim();
      if (filterManufacturer.trim()) params.manufacturer = filterManufacturer.trim();
      if (filterBatch.trim()) params.batch = filterBatch.trim();
      if (filterCategory) params.category = filterCategory;

      const response = await api.get('/user/medicines/search', { params });
      if (response.data.success) {
        setMedicines(response.data.data || []);
        setTotalCount(response.data.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to search medicines:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setQuery('');
    setActiveMode('ALL');
    setFilterName('');
    setFilterBrand('');
    setFilterGeneric('');
    setFilterManufacturer('');
    setFilterBatch('');
    setFilterCategory('');
  };

  const hasActiveFilters = Boolean(
    query.trim() ||
      filterName.trim() ||
      filterBrand.trim() ||
      filterGeneric.trim() ||
      filterManufacturer.trim() ||
      filterBatch.trim() ||
      filterCategory
  );

  // Convert Medicine object to VerificationResult format for inspection modal
  const verificationResultForInspection = useMemo<VerificationResult | null>(() => {
    if (!inspectMedicine) return null;

    const batch = inspectMedicine.active_batch || inspectMedicine.batches?.[0];
    const isExpired = batch?.is_expired || false;
    const isExpiringSoon = batch?.is_expiring_soon || false;
    const expiryClassification = (batch?.expiry_status as any) || (isExpired ? 'EXPIRED' : isExpiringSoon ? 'EXPIRING SOON' : 'VALID');

    return {
      found: true,
      barcode: batch?.barcode_value,
      verification: {
        status: isExpired ? 'EXPIRED' : (batch?.status === 'RECALLED' ? 'RECALLED' : 'AUTHENTIC_VALID'),
        expiry_status: expiryClassification,
        is_expired: isExpired,
        is_expiring_soon: isExpiringSoon,
        days_to_expiry: batch?.days_to_expiry ?? 0,
        warning_message: batch?.warning_message || null,
        detail_message: batch?.detail_message || `Registered record in national pharmaceutical database.`,
        verified_at: new Date().toISOString(),
        disclaimer: 'This read-only database query is for informational verification only. Consult a licensed medical professional before taking any pharmaceutical medicine.',
      },
      product: {
        id: inspectMedicine.id,
        name: inspectMedicine.product_name,
        brand_name: inspectMedicine.brand_name,
        generic_name: inspectMedicine.generic_name,
        manufacturer: inspectMedicine.manufacturer,
        composition: inspectMedicine.composition,
        strength: inspectMedicine.strength,
        dosage_form: inspectMedicine.dosage_form,
        pack_size: inspectMedicine.pack_size,
        drug_category: inspectMedicine.drug_category,
        description: inspectMedicine.description,
        prescription_required: inspectMedicine.prescription_required,
        country_of_origin: inspectMedicine.country_of_origin,
        product_image: inspectMedicine.product_image,
        status: inspectMedicine.status,
      },
      manufacturing: {
        batch_id: batch?.id || 0,
        batch_number: batch?.batch_number || 'REG-MASTER',
        manufacturing_date: batch?.manufacturing_date || 'N/A',
        expiry_date: batch?.expiry_date || 'N/A',
        mfg_license_number: batch?.mfg_license_number || 'N/A',
        country_of_origin: inspectMedicine.country_of_origin,
        batch_status: batch?.status || 'ACTIVE',
      },
      pricing: {
        mrp: batch?.mrp || 0,
        price_per_unit: batch?.price_per_unit,
      },
      medical_instructions: {
        usage_instructions: inspectMedicine.usage_instructions,
        side_effects: inspectMedicine.side_effects,
        warnings: inspectMedicine.warnings,
        storage_instructions: inspectMedicine.storage_instructions,
        dosage_information: inspectMedicine.strength,
      },
      barcode_details: {
        barcode_value: batch?.barcode_value || 'N/A',
        barcode_type: batch?.barcode_type || 'CODE128',
      },
    };
  }, [inspectMedicine]);

  return (
    <div className="container" style={{ padding: '36px 20px 80px', maxWidth: '1240px' }}>
      {/* ---------------------------------------------------------------- */}
      {/* PAGE HEADER                                                     */}
      {/* ---------------------------------------------------------------- */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '20px',
          marginBottom: '32px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#34d399',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                padding: '4px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              <ShieldCheck size={14} />
              VERIFIED PHARMACEUTICAL DIRECTORY
            </span>
            <span
              className="badge"
              style={{
                background: 'rgba(148, 163, 184, 0.15)',
                color: '#cbd5e1',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                padding: '4px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.78rem',
              }}
            >
              <Lock size={12} />
              READ-ONLY VIEW
            </span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.1rem',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.02em',
              margin: '0 0 8px',
            }}
          >
            Registered Medicines Search
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem', maxWidth: '720px', margin: 0 }}>
            Search official registered medicines by <strong>Medicine Name</strong>, <strong>Brand Name</strong>,{' '}
            <strong>Generic Formulation</strong>, <strong>Manufacturer</strong>, or <strong>Batch Number</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/scanner" className="btn btn-primary" style={{ gap: '8px' }}>
            <QrCode size={18} />
            Scan Barcode
          </Link>
          <Link to="/history" className="btn btn-secondary" style={{ gap: '8px' }}>
            <FileText size={18} />
            Scan History
          </Link>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* SEARCH CONTROLS & FILTER BAR                                    */}
      {/* ---------------------------------------------------------------- */}
      <div
        className="card"
        style={{
          marginBottom: '28px',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.85) 0%, rgba(30, 41, 59, 0.7) 100%)',
          borderColor: 'rgba(148, 163, 184, 0.2)',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
        }}
      >
        {/* Main Search Input */}
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <Search
            size={22}
            style={{
              position: 'absolute',
              left: '18px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#38bdf8',
            }}
          />
          <input
            id="medicine-search-input"
            type="text"
            className="input"
            style={{
              paddingLeft: '52px',
              paddingRight: query ? '44px' : '16px',
              height: '56px',
              fontSize: '1.05rem',
              background: 'rgba(10, 15, 29, 0.8)',
              borderColor: 'rgba(56, 189, 248, 0.35)',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
            }}
            placeholder={
              activeMode === 'ALL'
                ? 'Search by Medicine Name, Brand, Generic Formulation, Manufacturer, or Batch...'
                : activeMode === 'NAME'
                ? 'Search by Medicine Name (e.g. Augmentin 625, Dolo 650, Calpol)...'
                : activeMode === 'BRAND'
                ? 'Search by Brand Name (e.g. Augmentin, Dolo, Calpol, Pan)...'
                : activeMode === 'GENERIC'
                ? 'Search by Generic / Chemical Name (e.g. Paracetamol, Amoxicillin)...'
                : activeMode === 'MANUFACTURER'
                ? 'Search by Manufacturer (e.g. GlaxoSmithKline, Cipla, Alkem)...'
                : 'Search by Batch Number (e.g. AUG-24K09, DOL-24B12)...'
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{
                position: 'absolute',
                right: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'rgba(148, 163, 184, 0.15)',
                border: 'none',
                borderRadius: '50%',
                width: '28px',
                height: '28px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
              title="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Search Mode Quick Selectors */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginRight: '4px', fontWeight: 600 }}>
              Search in:
            </span>
            {(
              [
                { mode: 'ALL', label: 'All 5 Fields' },
                { mode: 'NAME', label: 'Medicine Name' },
                { mode: 'BRAND', label: 'Brand Name' },
                { mode: 'GENERIC', label: 'Generic Name' },
                { mode: 'MANUFACTURER', label: 'Manufacturer' },
                { mode: 'BATCH', label: 'Batch Number' },
              ] as const
            ).map((item) => {
              const active = activeMode === item.mode;
              return (
                <button
                  key={item.mode}
                  onClick={() => setActiveMode(item.mode)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    border: active ? '1px solid var(--primary)' : '1px solid rgba(148, 163, 184, 0.2)',
                    background: active ? 'rgba(16, 185, 129, 0.18)' : 'rgba(15, 23, 42, 0.5)',
                    color: active ? '#34d399' : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="btn btn-secondary"
              style={{
                padding: '6px 12px',
                fontSize: '0.82rem',
                gap: '6px',
                borderColor: showAdvancedFilters ? 'var(--primary)' : undefined,
                color: showAdvancedFilters ? '#34d399' : undefined,
              }}
            >
              <SlidersHorizontal size={14} />
              {showAdvancedFilters ? 'Hide Specific Filters' : 'Specific Field Filters'}
            </button>

            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem', gap: '6px' }}
                title="Reset all filters"
              >
                <RotateCcw size={14} />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Specific Field Filter Grid */}
        {showAdvancedFilters && (
          <div
            style={{
              marginTop: '18px',
              paddingTop: '18px',
              borderTop: '1px solid rgba(148, 163, 184, 0.15)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', fontWeight: 600 }}>
                Medicine / Product Name
              </label>
              <input
                type="text"
                className="input"
                style={{ height: '38px', fontSize: '0.85rem' }}
                placeholder="e.g. Augmentin 625..."
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', fontWeight: 600 }}>
                Brand Name
              </label>
              <input
                type="text"
                className="input"
                style={{ height: '38px', fontSize: '0.85rem' }}
                placeholder="e.g. Dolo, Calpol..."
                value={filterBrand}
                onChange={(e) => setFilterBrand(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', fontWeight: 600 }}>
                Generic Formulation
              </label>
              <input
                type="text"
                className="input"
                style={{ height: '38px', fontSize: '0.85rem' }}
                placeholder="e.g. Paracetamol, Metformin..."
                value={filterGeneric}
                onChange={(e) => setFilterGeneric(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', fontWeight: 600 }}>
                Manufacturer
              </label>
              <input
                type="text"
                className="input"
                style={{ height: '38px', fontSize: '0.85rem' }}
                placeholder="e.g. Cipla, GSK, Alkem..."
                value={filterManufacturer}
                onChange={(e) => setFilterManufacturer(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', fontWeight: 600 }}>
                Batch Number
              </label>
              <input
                type="text"
                className="input"
                style={{ height: '38px', fontSize: '0.85rem' }}
                placeholder="e.g. AUG-24K09..."
                value={filterBatch}
                onChange={(e) => setFilterBatch(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '5px', fontWeight: 600 }}>
                Drug Category
              </label>
              <select
                className="input"
                style={{ height: '38px', fontSize: '0.85rem' }}
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="Antibiotic / Penicillin">Antibiotic / Penicillin</option>
                <option value="Antipyretic / Analgesic">Antipyretic / Analgesic</option>
                <option value="Antidiabetic / Biguanide">Antidiabetic / Biguanide</option>
                <option value="Proton Pump Inhibitor">Proton Pump Inhibitor</option>
                <option value="Antibiotic / Macrolide">Antibiotic / Macrolide</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* SEARCH RESULTS HEADER                                           */}
      {/* ---------------------------------------------------------------- */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Matching Results:
          </span>
          <span
            className="badge badge-info"
            style={{ fontSize: '0.85rem', padding: '4px 10px', fontWeight: 800 }}
          >
            {loading ? 'Searching...' : `${totalCount} ${totalCount === 1 ? 'Medicine' : 'Medicines'} Found`}
          </span>
          {hasActiveFilters && (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              (Filtered by criteria)
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          <Lock size={13} />
          <span>Read-only reference (editing restricted to administrators)</span>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* RESULTS LISTING                                                 */}
      {/* ---------------------------------------------------------------- */}
      {loading ? (
        <div style={{ padding: '60px 0', textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            Searching registered medicines registry...
          </p>
        </div>
      ) : medicines.length === 0 ? (
        <div
          className="card"
          style={{
            padding: '50px 24px',
            textAlign: 'center',
            background: 'rgba(15, 23, 42, 0.4)',
            borderColor: 'rgba(148, 163, 184, 0.15)',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '20px',
              background: 'rgba(148, 163, 184, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: 'var(--text-muted)',
            }}
          >
            <Search size={30} />
          </div>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#ffffff', margin: '0 0 8px' }}>
            No registered medicines found
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '480px', margin: '0 auto 20px' }}>
            No registered medicines matched your current search filters. Try searching by generic active ingredient (e.g., Paracetamol, Amoxicillin) or brand name.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            <button onClick={handleResetFilters} className="btn btn-secondary">
              Reset Filters
            </button>
            <Link to="/scanner" className="btn btn-primary">
              <QrCode size={16} /> Scan Barcode Instead
            </Link>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {medicines.map((med) => {
            const hasExpired = med.has_expired_batches;
            const hasExpiringSoon = med.has_expiring_soon_batches;
            const activeBatch = med.active_batch || med.batches?.[0];

            return (
              <div
                key={med.id}
                className="card"
                style={{
                  background: 'rgba(15, 23, 42, 0.75)',
                  borderColor: hasExpired
                    ? 'rgba(244, 63, 94, 0.35)'
                    : hasExpiringSoon
                    ? 'rgba(245, 158, 11, 0.35)'
                    : 'rgba(148, 163, 184, 0.2)',
                  transition: 'all 0.2s ease',
                  padding: '24px',
                }}
              >
                {/* Medicine Header Section */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '16px',
                    borderBottom: '1px solid rgba(148, 163, 184, 0.12)',
                    paddingBottom: '16px',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flex: 1, minWidth: '280px' }}>
                    {/* Medicine Pill Icon Avatar */}
                    <div
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '14px',
                        background: hasExpired
                          ? 'linear-gradient(135deg, rgba(244, 63, 94, 0.25) 0%, rgba(225, 29, 72, 0.1) 100%)'
                          : 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.2) 100%)',
                        border: `1px solid ${hasExpired ? 'rgba(244, 63, 94, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: hasExpired ? '#f43f5e' : '#10b981',
                        flexShrink: 0,
                      }}
                    >
                      <Pill size={26} />
                    </div>

                    <div>
                      {/* Name & Badges */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                        <h2
                          style={{
                            fontSize: '1.3rem',
                            fontWeight: 800,
                            color: '#ffffff',
                            margin: 0,
                            letterSpacing: '-0.01em',
                          }}
                        >
                          {med.product_name}
                        </h2>
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(56, 189, 248, 0.15)',
                            color: '#38bdf8',
                            border: '1px solid rgba(56, 189, 248, 0.3)',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                          }}
                        >
                          Brand: {med.brand_name}
                        </span>
                        {med.prescription_required ? (
                          <span
                            className="badge badge-warning"
                            style={{ fontSize: '0.72rem', fontWeight: 700 }}
                          >
                            Rx Required
                          </span>
                        ) : (
                          <span
                            className="badge badge-success"
                            style={{ fontSize: '0.72rem', fontWeight: 700 }}
                          >
                            OTC
                          </span>
                        )}
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(148, 163, 184, 0.1)',
                            color: 'var(--text-secondary)',
                            fontSize: '0.72rem',
                          }}
                        >
                          {med.drug_category}
                        </span>
                      </div>

                      {/* Generic Formulation */}
                      <div
                        style={{
                          fontSize: '0.9rem',
                          color: '#38bdf8',
                          fontWeight: 600,
                          marginBottom: '4px',
                        }}
                      >
                        Generic: {med.generic_name}
                      </div>

                      {/* Manufacturer */}
                      <div
                        style={{
                          fontSize: '0.82rem',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Building2 size={14} />
                        <span>
                          Manufacturer: <strong>{med.manufacturer}</strong> ({med.country_of_origin})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Read-Only Action: Inspect Button */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      onClick={() => setInspectMedicine(med)}
                      className="btn btn-primary"
                      style={{ padding: '8px 16px', fontSize: '0.85rem', gap: '6px' }}
                    >
                      <Eye size={16} />
                      Inspect Clinical Details
                    </button>
                  </div>
                </div>

                {/* Form & Strength Specs Row */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '16px',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                    marginBottom: '16px',
                    padding: '10px 14px',
                    background: 'rgba(10, 15, 29, 0.5)',
                    borderRadius: '10px',
                    border: '1px solid rgba(148, 163, 184, 0.1)',
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Strength: </span>
                    <strong style={{ color: '#ffffff' }}>{med.strength}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Dosage Form: </span>
                    <strong style={{ color: '#ffffff' }}>{med.dosage_form}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Packaging: </span>
                    <strong style={{ color: '#ffffff' }}>{med.pack_size}</strong>
                  </div>
                  <div style={{ marginLeft: 'auto' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Registered Batches: </span>
                    <strong style={{ color: '#34d399' }}>{med.batches?.length || 0} Batches</strong>
                  </div>
                </div>

                {/* Registered Batches List */}
                {med.batches && med.batches.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: 'var(--text-muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        marginBottom: '8px',
                      }}
                    >
                      Registered Batches & Expiry Status:
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px' }}>
                      {med.batches.map((batch) => {
                        const isExpired = batch.is_expired;
                        const isExpiringSoon = batch.is_expiring_soon;

                        return (
                          <div
                            key={batch.id}
                            style={{
                              padding: '10px 14px',
                              borderRadius: '8px',
                              background: isExpired
                                ? 'rgba(244, 63, 94, 0.12)'
                                : isExpiringSoon
                                ? 'rgba(245, 158, 11, 0.12)'
                                : 'rgba(30, 41, 59, 0.5)',
                              border: `1px solid ${
                                isExpired
                                  ? 'rgba(244, 63, 94, 0.35)'
                                  : isExpiringSoon
                                  ? 'rgba(245, 158, 11, 0.35)'
                                  : 'rgba(148, 163, 184, 0.15)'
                              }`,
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '10px',
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span>Batch: {batch.batch_number}</span>
                                <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#38bdf8' }}>
                                  ({batch.barcode_value})
                                </span>
                              </div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                Expires: <strong>{batch.expiry_date}</strong> • MRP: <strong>₹{Number(batch.mrp).toFixed(2)}</strong>
                              </div>
                            </div>

                            <div>
                              <span
                                className={`badge ${
                                  isExpired
                                    ? 'badge-danger'
                                    : isExpiringSoon
                                    ? 'badge-warning'
                                    : 'badge-success'
                                }`}
                                style={{ fontSize: '0.72rem', fontWeight: 800 }}
                              >
                                {batch.expiry_status || (isExpired ? 'EXPIRED' : isExpiringSoon ? 'EXPIRING SOON' : 'VALID')}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Prominent Warning if any batch is expired */}
                {hasExpired && (
                  <div
                    style={{
                      marginTop: '14px',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: 'rgba(225, 29, 72, 0.18)',
                      border: '1px solid rgba(244, 63, 94, 0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      color: '#fecdd3',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                    }}
                  >
                    <AlertTriangle size={18} style={{ color: '#f43f5e', flexShrink: 0 }} />
                    <span>
                      WARNING: An associated batch of this medicine has expired. Do not use expired batches without consulting a qualified healthcare professional.
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* READ-ONLY CLINICAL DETAILS MODAL                                */}
      {/* ---------------------------------------------------------------- */}
      {inspectMedicine && verificationResultForInspection && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setInspectMedicine(null)}
        >
          <div
            style={{
              background: '#0a0f1d',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              borderRadius: '20px',
              maxWidth: '900px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '28px',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.6)',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                paddingBottom: '16px',
                borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'rgba(16, 185, 129, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#34d399',
                  }}
                >
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                    Official Medicine Information
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Lock size={12} /> Read-only registry inspection (User editing restricted)
                  </span>
                </div>
              </div>

              <button
                onClick={() => setInspectMedicine(null)}
                style={{
                  background: 'rgba(148, 163, 184, 0.1)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  borderRadius: '10px',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Medicine Clinical Details Component */}
            <MedicineDetailsCard data={verificationResultForInspection} />

            {/* Read-Only Notice at Footer */}
            <div
              style={{
                marginTop: '24px',
                paddingTop: '16px',
                borderTop: '1px solid rgba(148, 163, 184, 0.12)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                ℹ️ Registered pharmaceutical data cannot be modified by user accounts.
              </span>
              <button
                onClick={() => setInspectMedicine(null)}
                className="btn btn-secondary"
                style={{ padding: '8px 20px' }}
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicineSearchPage;
