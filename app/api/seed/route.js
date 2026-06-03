import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Product from '@/models/Product';

const SEED_PRODUCTS = [
  { name: 'Paracetamol API', sku: 'PARA-API-001', category: 'APIs', description: 'High purity Paracetamol Active Pharmaceutical Ingredient', dimension: 'weight', basePrice: 2.5, stockQuantity: 500000, minOrderQty: 100 },
  { name: 'Ethanol 99%', sku: 'ETH-99-001', category: 'Solvents', description: 'Laboratory grade ethanol 99% purity', dimension: 'volume', basePrice: 0.08, stockQuantity: 200000, minOrderQty: 500 },
  { name: 'Ibuprofen Tablets 400mg', sku: 'IBU-TAB-400', category: 'Finished Goods', description: 'Film-coated ibuprofen tablets 400mg', dimension: 'count', basePrice: 4.5, stockQuantity: 50000, minOrderQty: 100 },
  { name: 'Sodium Chloride USP', sku: 'NACL-USP-001', category: 'Excipients', description: 'United States Pharmacopeia grade NaCl', dimension: 'weight', basePrice: 0.05, stockQuantity: 1000000, minOrderQty: 1000 },
  { name: 'Acetonitrile HPLC Grade', sku: 'ACN-HPLC-001', category: 'Solvents', description: 'HPLC grade acetonitrile ≥99.9%', dimension: 'volume', basePrice: 0.25, stockQuantity: 50000, minOrderQty: 1000 },
  { name: 'Amoxicillin Trihydrate', sku: 'AMOX-TH-001', category: 'APIs', description: 'Amoxicillin trihydrate BP grade', dimension: 'weight', basePrice: 8.0, stockQuantity: 250000, minOrderQty: 500 },
  { name: 'Capsule Shells Size 0', sku: 'CAP-0-001', category: 'Packaging', description: 'Hard gelatin capsule shells size 0', dimension: 'count', basePrice: 0.75, stockQuantity: 1000000, minOrderQty: 1000 },
  { name: 'Methanol AR Grade', sku: 'METH-AR-001', category: 'Solvents', description: 'Analytical reagent grade methanol', dimension: 'volume', basePrice: 0.12, stockQuantity: 100000, minOrderQty: 1000 },
];

export async function GET(request) {
  try {
    await dbConnect();

    // Check if already seeded
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      return NextResponse.json({ message: 'Already seeded. Use ?force=true to re-seed.' });
    }

    // Create admin
    const adminHash = await bcrypt.hash('admin123', 12);
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@aasamed.com',
      passwordHash: adminHash,
      role: 'admin',
    });

    // Create test seller
    const sellerHash = await bcrypt.hash('seller123', 12);
    await User.create({
      name: 'Test Seller',
      email: 'seller@aasamed.com',
      passwordHash: sellerHash,
      role: 'seller',
    });

    // Create products
    const products = await Product.insertMany(
      SEED_PRODUCTS.map(p => ({
        ...p,
        baseUnit: p.dimension === 'weight' ? 'g' : p.dimension === 'volume' ? 'mL' : 'unit',
        createdBy: admin._id,
      }))
    );

    return NextResponse.json({
      message: 'Seed successful',
      admin: { email: 'admin@aasamed.com', password: 'admin123' },
      seller: { email: 'seller@aasamed.com', password: 'seller123' },
      productsCreated: products.length,
    });
  } catch (err) {
    console.error('Seed error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
