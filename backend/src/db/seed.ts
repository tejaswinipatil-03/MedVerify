import bcrypt from 'bcryptjs';
import { pool, testDbConnection } from './connection.js';
import { generateUniqueBarcodeValue, generateBarcodeSvg } from '../utils/barcode.js';

export async function runSeed() {
  console.log('[Seed] Starting database seeding...');
  await testDbConnection();

  // 1. Seed Users
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const userPasswordHash = await bcrypt.hash('User@123', 10);

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, 'ADMIN')
     ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = 'ADMIN'`,
    ['System Administrator', 'admin@medverify.com', adminPasswordHash]
  );

  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES (?, ?, ?, 'USER')
     ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = 'USER'`,
    ['Dr. Sarah Jenkins', 'user@medverify.com', userPasswordHash]
  );

  console.log('[Seed] Default users ensured: admin@medverify.com and user@medverify.com');

  // Check if medicines already seeded
  const [existingMeds]: any = await pool.query('SELECT COUNT(*) as count FROM medicines');
  if (existingMeds[0].count > 0) {
    console.log(`[Seed] Database already contains ${existingMeds[0].count} medicines. Seed complete.`);
    return;
  }

  // 2. Sample Medicines Data
  const sampleMedicines = [
    {
      product_name: 'Augmentin 625 Duo Tablet',
      brand_name: 'Augmentin',
      generic_name: 'Amoxicillin and Potassium Clavulanate Tablets IP',
      manufacturer: 'GlaxoSmithKline Pharmaceuticals Ltd',
      composition: 'Amoxicillin Trihydrate IP eq. to Amoxicillin 500 mg, Potassium Clavulanate Diluted IP eq. to Clavulanic Acid 125 mg',
      strength: '625 mg (500mg + 125mg)',
      dosage_form: 'Tablet',
      pack_size: '10 Tablets / Strip',
      drug_category: 'Antibiotic / Penicillin',
      description: 'Augmentin 625 Duo Tablet is a penicillin-type of antibiotic that helps your body fight infections caused by bacteria. It is used to treat infections of the lungs, ear, nasal sinus, urinary tract, skin and soft tissue.',
      usage_instructions: 'Take this medicine with a meal or snack to reduce stomach upset. Swallow the tablet whole with a glass of water. Do not crush or chew.',
      side_effects: 'Nausea, vomiting, diarrhea, mild skin rash, fungal infections (candidiasis).',
      warnings: 'Inform your doctor if you have a history of penicillin allergy, liver problems, or kidney disease. Complete the full prescribed course even if symptoms resolve early.',
      storage_instructions: 'Store protected from moisture at a temperature not exceeding 25°C. Keep out of reach of children.',
      prescription_required: true,
      country_of_origin: 'India',
      batches: [
        {
          batch_number: 'AUG-24K09',
          manufacturing_date: '2026-01-15',
          expiry_date: '2027-12-31',
          mrp: 204.50,
          price_per_unit: 20.45,
          mfg_license_number: 'G/25/1482',
          status: 'ACTIVE',
        },
        {
          batch_number: 'AUG-23H02',
          manufacturing_date: '2023-08-10',
          expiry_date: '2025-07-31',
          mrp: 185.00,
          price_per_unit: 18.50,
          mfg_license_number: 'G/25/1482',
          status: 'EXPIRED',
        }
      ]
    },
    {
      product_name: 'Calpol 500mg Tablet',
      brand_name: 'Calpol',
      generic_name: 'Paracetamol Tablets IP',
      manufacturer: 'GlaxoSmithKline Pharmaceuticals Ltd',
      composition: 'Paracetamol IP 500 mg',
      strength: '500 mg',
      dosage_form: 'Tablet',
      pack_size: '15 Tablets / Strip',
      drug_category: 'Analgesic / Antipyretic',
      description: 'Calpol 500mg Tablet is an effective analgesic (pain reliever) and antipyretic (fever reducer). It relieves mild to moderate pain including headache, toothache, muscle aches, backache, and fever.',
      usage_instructions: 'Take 1 to 2 tablets every 4 to 6 hours as needed. Do not exceed 4000 mg (8 tablets) in 24 hours. Can be taken with or without food.',
      side_effects: 'Generally well tolerated at recommended dosages. Rare side effects include skin rash, allergic reaction, or liver toxicity with overdose.',
      warnings: 'Do not take with other paracetamol-containing products. Avoid alcohol consumption during treatment. Consult a physician if fever lasts more than 3 days.',
      storage_instructions: 'Store below 30°C in a dry place. Protect from light.',
      prescription_required: false,
      country_of_origin: 'India',
      batches: [
        {
          batch_number: 'CLP-25B12',
          manufacturing_date: '2026-02-01',
          expiry_date: '2028-01-31',
          mrp: 32.50,
          price_per_unit: 2.16,
          mfg_license_number: 'MH/102/2019',
          status: 'ACTIVE',
        }
      ]
    },
    {
      product_name: 'Pan 40 Gastro-Resistant Tablet',
      brand_name: 'Pan',
      generic_name: 'Pantoprazole Sodium Gastro-Resistant Tablets IP',
      manufacturer: 'Alkem Laboratories Ltd',
      composition: 'Pantoprazole Sodium Sesquihydrate IP equivalent to Pantoprazole 40 mg',
      strength: '40 mg',
      dosage_form: 'Tablet',
      pack_size: '15 Tablets / Strip',
      drug_category: 'Proton Pump Inhibitor (Antacid)',
      description: 'Pan 40 Tablet is a proton pump inhibitor that reduces the amount of acid produced in your stomach. It is prescribed for GERD, peptic ulcers, and acid reflux symptoms.',
      usage_instructions: 'Take once daily in the morning, 1 hour before breakfast. Swallow whole; do not break, chew, or crush.',
      side_effects: 'Headache, diarrhea, nausea, abdominal pain, flatulence, dizziness.',
      warnings: 'Long-term use may reduce magnesium or vitamin B12 absorption. Report any unexplained persistent diarrhea or joint pain.',
      storage_instructions: 'Store below 25°C. Protect from light and moisture.',
      prescription_required: true,
      country_of_origin: 'India',
      batches: [
        {
          batch_number: 'PAN-25M88',
          manufacturing_date: '2026-03-10',
          expiry_date: '2028-02-28',
          mrp: 162.00,
          price_per_unit: 10.80,
          mfg_license_number: 'HP/DR/08/94',
          status: 'ACTIVE',
        }
      ]
    },
    {
      product_name: 'Azee 500mg Tablet',
      brand_name: 'Azee',
      generic_name: 'Azithromycin Tablets IP',
      manufacturer: 'Cipla Limited',
      composition: 'Azithromycin Dihydrate IP eq. to Azithromycin (Anhydrous) 500 mg',
      strength: '500 mg',
      dosage_form: 'Tablet',
      pack_size: '5 Tablets / Strip',
      drug_category: 'Macrolide Antibiotic',
      description: 'Azee 500 Tablet is an antibiotic used to treat various types of bacterial infections of the respiratory tract, ear, nose, throat, lungs, skin, and eyes in adults and children.',
      usage_instructions: 'Take once daily at the same time every day. Can be taken with or without food, though taking with food may reduce gastric irritation.',
      side_effects: 'Diarrhea, vomiting, headache, nausea, abdominal cramps.',
      warnings: 'Complete the entire course prescribed. Avoid taking aluminum or magnesium-containing antacids simultaneously.',
      storage_instructions: 'Store below 30°C in a dry place. Protect from heat and light.',
      prescription_required: true,
      country_of_origin: 'India',
      batches: [
        {
          batch_number: 'AZE-24F41',
          manufacturing_date: '2026-02-18',
          expiry_date: '2027-08-31',
          mrp: 131.75,
          price_per_unit: 26.35,
          mfg_license_number: 'MH/101/DR/2014',
          status: 'ACTIVE',
        }
      ]
    },
    {
      product_name: 'Glycomet 500 SR Tablet',
      brand_name: 'Glycomet',
      generic_name: 'Metformin Hydrochloride Sustained Release Tablets IP',
      manufacturer: 'USV Private Limited',
      composition: 'Metformin Hydrochloride IP 500 mg (in sustained-release form)',
      strength: '500 mg',
      dosage_form: 'Sustained-Release Tablet',
      pack_size: '20 Tablets / Strip',
      drug_category: 'Antidiabetic (Biguanide)',
      description: 'Glycomet 500 SR Tablet belongs to a category of medicines called biguanides. It is used in type 2 diabetes mellitus to help control blood glucose levels in combination with diet and exercise.',
      usage_instructions: 'Take with or immediately after the evening meal with water. Swallow whole.',
      side_effects: 'Hypoglycemia (when used with other antidiabetics), taste changes, nausea, abdominal discomfort.',
      warnings: 'Notify your doctor of kidney or liver impairment. Discontinue temporarily before contrast radiologic procedures.',
      storage_instructions: 'Store at room temperature not exceeding 25°C. Keep container tightly closed.',
      prescription_required: true,
      country_of_origin: 'India',
      batches: [
        {
          batch_number: 'GLY-25A05',
          manufacturing_date: '2026-01-05',
          expiry_date: '2027-12-31',
          mrp: 48.00,
          price_per_unit: 2.40,
          mfg_license_number: 'GA/DRUG/28/1999',
          status: 'ACTIVE',
        }
      ]
    }
  ];

  for (const med of sampleMedicines) {
    const [result]: any = await pool.query(
      `INSERT INTO medicines (
        product_name, brand_name, generic_name, manufacturer, composition,
        strength, dosage_form, pack_size, drug_category, description,
        usage_instructions, side_effects, warnings, storage_instructions,
        prescription_required, country_of_origin, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [
        med.product_name,
        med.brand_name,
        med.generic_name,
        med.manufacturer,
        med.composition,
        med.strength,
        med.dosage_form,
        med.pack_size,
        med.drug_category,
        med.description,
        med.usage_instructions,
        med.side_effects,
        med.warnings,
        med.storage_instructions,
        med.prescription_required,
        med.country_of_origin,
      ]
    );

    const medicineId = result.insertId;

    for (const b of med.batches) {
      const barcodeValue = await generateUniqueBarcodeValue();
      const barcodeSvg = await generateBarcodeSvg(barcodeValue);

      await pool.query(
        `INSERT INTO medicine_batches (
          medicine_id, batch_number, manufacturing_date, expiry_date,
          mrp, price_per_unit, mfg_license_number, barcode_value,
          barcode_type, barcode_image_svg, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'CODE128', ?, ?)`,
        [
          medicineId,
          b.batch_number,
          b.manufacturing_date,
          b.expiry_date,
          b.mrp,
          b.price_per_unit,
          b.mfg_license_number,
          barcodeValue,
          barcodeSvg,
          b.status,
        ]
      );

      console.log(`[Seed] Added Batch "${b.batch_number}" for "${med.product_name}" -> Barcode: ${barcodeValue} (${b.status})`);
    }
  }

  console.log('[Seed] Database successfully populated with realistic medicine data.');
}

// Direct execution
if (process.argv[1]?.includes('seed')) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Error:', err);
      process.exit(1);
    });
}
