import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { api } from '../../services/api.js';
import { BarcodeModal } from '../../components/BarcodeModal.js';
import {
  Pill,
  Save,
  Sparkles,
  Package,
  Calendar,
  AlertCircle,
  FileText,
  Upload,
  ArrowLeft,
  Check,
} from 'lucide-react';

export const AddMedicinePage: React.FC = () => {
  const navigate = useNavigate();

  // Form states
  const [formData, setFormData] = useState({
    product_name: '',
    brand_name: '',
    generic_name: '',
    manufacturer: '',
    composition: '',
    strength: '',
    dosage_form: 'Tablet',
    pack_size: '',
    drug_category: 'Antibiotic',
    country_of_origin: 'India',
    prescription_required: false,
    batch_number: '',
    manufacturing_date: '',
    expiry_date: '',
    mrp: '',
    price_per_unit: '',
    mfg_license_number: '',
    description: '',
    usage_instructions: '',
    side_effects: '',
    warnings: '',
    storage_instructions: '',
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Success Barcode Modal state
  const [createdBarcode, setCreatedBarcode] = useState<any | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleFillSampleData = () => {
    const randomBatch = Math.floor(1000 + Math.random() * 9000);
    setFormData({
      product_name: 'Azithral 500 Tablet',
      brand_name: 'Azithral',
      generic_name: 'Azithromycin Tablets IP',
      manufacturer: 'Alembic Pharmaceuticals Ltd',
      composition: 'Each film coated tablet contains: Azithromycin Dihydrate IP equivalent to Azithromycin (Anhydrous) 500 mg',
      strength: '500 mg',
      dosage_form: 'Tablet',
      pack_size: '5 Tablets / Strip',
      drug_category: 'Antibiotic / Macrolide',
      country_of_origin: 'India',
      prescription_required: true,
      batch_number: `AZT-${randomBatch}`,
      manufacturing_date: '2026-03-01',
      expiry_date: '2028-02-28',
      mrp: '128.50',
      price_per_unit: '25.70',
      mfg_license_number: 'G/25/1892',
      description: 'Azithral 500 Tablet is an antibiotic used to treat various types of bacterial infections of the respiratory tract, ear, nose, throat, lungs, skin, and eyes.',
      usage_instructions: 'Take 1 tablet once daily, either 1 hour before or 2 hours after meals, with a full glass of water.',
      side_effects: 'Diarrhea, nausea, abdominal cramps, vomiting, headache.',
      warnings: 'Complete the entire course prescribed. Do not consume simultaneously with antacids containing aluminum or magnesium.',
      storage_instructions: 'Store protected from light and moisture, at a temperature not exceeding 30°C.',
    });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value.toString());
      });

      if (imageFile) {
        data.append('product_image', imageFile);
      }

      const response = await api.post('/admin/medicines', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data.success) {
        // Fire confetti!
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}

        setCreatedBarcode({
          productName: formData.product_name,
          brandName: formData.brand_name,
          batchNumber: response.data.batch.batch_number,
          expiryDate: response.data.batch.expiry_date,
          barcodeValue: response.data.batch.barcode_value,
          barcodeSvg: response.data.batch.barcode_image_svg,
          mrp: response.data.batch.mrp,
        });
      }
    } catch (err: any) {
      console.error('Failed to create medicine:', err);
      setError(err.response?.data?.message || 'Failed to create medicine. Please verify all required fields.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: '1000px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px' }}>
        <div>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="btn btn-secondary"
            style={{ marginBottom: '12px', padding: '6px 12px', fontSize: '0.82rem' }}
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </button>
          <h1 style={{ fontSize: '1.9rem', marginBottom: '4px' }}>Add New Pharmaceutical Medicine</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Enter official pharmaceutical details. A unique Code 128 barcode will be generated automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFillSampleData}
          className="btn btn-secondary"
          style={{ borderColor: 'rgba(6, 182, 212, 0.4)', color: '#38bdf8' }}
        >
          <Sparkles size={16} />
          Auto-Fill Sample Data
        </button>
      </div>

      {error && (
        <div style={{
          background: 'rgba(244, 63, 94, 0.15)',
          border: '1px solid rgba(244, 63, 94, 0.3)',
          borderRadius: '12px',
          padding: '14px 18px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: '#fb7185',
        }}>
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        
        {/* Section 1: Product Identification */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontWeight: 700, marginBottom: '20px' }}>
            <Package size={20} />
            <span>1. PRODUCT IDENTIFICATION</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Medicine / Product Name *
              </label>
              <input
                type="text"
                required
                name="product_name"
                value={formData.product_name}
                onChange={handleInputChange}
                placeholder="e.g. Augmentin 625 Duo Tablet"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Brand Name *
              </label>
              <input
                type="text"
                required
                name="brand_name"
                value={formData.brand_name}
                onChange={handleInputChange}
                placeholder="e.g. Augmentin"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Generic Name (Active Substance) *
              </label>
              <input
                type="text"
                required
                name="generic_name"
                value={formData.generic_name}
                onChange={handleInputChange}
                placeholder="e.g. Amoxicillin and Potassium Clavulanate"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Manufacturer Name *
              </label>
              <input
                type="text"
                required
                name="manufacturer"
                value={formData.manufacturer}
                onChange={handleInputChange}
                placeholder="e.g. GlaxoSmithKline Pharmaceuticals Ltd"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Formulation & Packaging */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#06b6d4', fontWeight: 700, marginBottom: '20px' }}>
            <Pill size={20} />
            <span>2. FORMULATION & PACKAGING</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Strength *
              </label>
              <input
                type="text"
                required
                name="strength"
                value={formData.strength}
                onChange={handleInputChange}
                placeholder="e.g. 500 mg or 10 mg/ml"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Dosage Form *
              </label>
              <select name="dosage_form" value={formData.dosage_form} onChange={handleInputChange}>
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Syrup">Syrup / Suspension</option>
                <option value="Injection">Injection</option>
                <option value="Ointment">Ointment / Cream</option>
                <option value="Eye Drops">Eye / Ear Drops</option>
                <option value="Inhaler">Inhaler</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Pack Size *
              </label>
              <input
                type="text"
                required
                name="pack_size"
                value={formData.pack_size}
                onChange={handleInputChange}
                placeholder="e.g. 10 Tablets / Strip"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Drug Category *
              </label>
              <input
                type="text"
                required
                name="drug_category"
                value={formData.drug_category}
                onChange={handleInputChange}
                placeholder="e.g. Antibiotic, Analgesic, Antacid"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Country of Origin
              </label>
              <input
                type="text"
                name="country_of_origin"
                value={formData.country_of_origin}
                onChange={handleInputChange}
                placeholder="e.g. India"
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '24px' }}>
              <input
                type="checkbox"
                id="prescription_required"
                name="prescription_required"
                checked={formData.prescription_required}
                onChange={handleInputChange}
                style={{ width: '20px', height: '20px', accentColor: '#10b981' }}
              />
              <label htmlFor="prescription_required" style={{ fontSize: '0.9rem', color: '#f1f5f9', cursor: 'pointer' }}>
                Prescription Required (Schedule H / Rx)
              </label>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Composition / Ingredients *
            </label>
            <textarea
              required
              rows={2}
              name="composition"
              value={formData.composition}
              onChange={handleInputChange}
              placeholder="e.g. Amoxicillin Trihydrate IP eq. to Amoxicillin 500 mg, Potassium Clavulanate 125 mg"
            />
          </div>
        </div>

        {/* Section 3: Initial Manufacturing Batch & Pricing */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f59e0b', fontWeight: 700, marginBottom: '20px' }}>
            <Calendar size={20} />
            <span>3. INITIAL PRODUCTION BATCH & PRICING</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Batch / Lot Number *
              </label>
              <input
                type="text"
                required
                name="batch_number"
                value={formData.batch_number}
                onChange={handleInputChange}
                placeholder="e.g. AUG-26X01"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Manufacturing Date *
              </label>
              <input
                type="date"
                required
                name="manufacturing_date"
                value={formData.manufacturing_date}
                onChange={handleInputChange}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Expiry Date *
              </label>
              <input
                type="date"
                required
                name="expiry_date"
                value={formData.expiry_date}
                onChange={handleInputChange}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                MRP / Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                name="mrp"
                value={formData.mrp}
                onChange={handleInputChange}
                placeholder="e.g. 204.50"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Price Per Unit (Optional)
              </label>
              <input
                type="number"
                step="0.01"
                name="price_per_unit"
                value={formData.price_per_unit}
                onChange={handleInputChange}
                placeholder="e.g. 20.45"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Manufacturing License Info
              </label>
              <input
                type="text"
                name="mfg_license_number"
                value={formData.mfg_license_number}
                onChange={handleInputChange}
                placeholder="e.g. G/25/1482"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Clinical Instructions & Precautions */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#a855f7', fontWeight: 700, marginBottom: '20px' }}>
            <FileText size={20} />
            <span>4. CLINICAL USAGE, PRECAUTIONS & STORAGE</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Usage Instructions *
              </label>
              <textarea
                required
                rows={2}
                name="usage_instructions"
                value={formData.usage_instructions}
                onChange={handleInputChange}
                placeholder="Directions for administration (e.g. Take with food, swallow whole)"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Side Effects *
              </label>
              <textarea
                required
                rows={2}
                name="side_effects"
                value={formData.side_effects}
                onChange={handleInputChange}
                placeholder="Documented adverse reactions (e.g. Nausea, headache, mild skin rash)"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Warnings & Precautions *
              </label>
              <textarea
                required
                rows={2}
                name="warnings"
                value={formData.warnings}
                onChange={handleInputChange}
                placeholder="Contraindications, allergy alerts, drug interactions"
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Storage Instructions *
              </label>
              <textarea
                required
                rows={2}
                name="storage_instructions"
                value={formData.storage_instructions}
                onChange={handleInputChange}
                placeholder="Storage temperature and conditions (e.g. Store below 25°C, protect from light)"
              />
            </div>
          </div>

          <div style={{ marginTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Product Description (Optional)
            </label>
            <textarea
              rows={2}
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Clinical overview and therapeutic class indication"
            />
          </div>

          {/* Package Image Upload */}
          <div style={{ marginTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Package / Medicine Image (Optional)
            </label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              background: 'var(--bg-input)',
              padding: '12px',
              borderRadius: '12px',
              border: '1px dashed var(--border-subtle)',
            }}>
              <Upload size={20} color="var(--text-muted)" />
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                style={{ background: 'transparent', border: 'none', padding: 0 }}
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="btn btn-secondary"
            style={{ padding: '12px 24px' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ padding: '12px 32px', fontSize: '1rem' }}
          >
            {loading ? (
              <span>Registering & Generating Barcode...</span>
            ) : (
              <>
                <Save size={18} />
                <span>Save Medicine & Generate Barcode</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Success Modal */}
      {createdBarcode && (
        <BarcodeModal
          isOpen={true}
          onClose={() => {
            setCreatedBarcode(null);
            navigate('/admin/medicines');
          }}
          productName={createdBarcode.productName}
          brandName={createdBarcode.brandName}
          batchNumber={createdBarcode.batchNumber}
          expiryDate={createdBarcode.expiryDate}
          barcodeValue={createdBarcode.barcodeValue}
          barcodeSvg={createdBarcode.barcodeSvg}
          mrp={createdBarcode.mrp}
        />
      )}
    </div>
  );
};
