import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';
import { BASE_UNITS } from '@/lib/units';

export const dynamic = 'force-dynamic';

// GET /api/products — search, filter, paginate
export async function GET(request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const dimension = searchParams.get('dimension') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const showInactive = searchParams.get('showInactive') === 'true';

    const query = {};
    if (!showInactive) query.isActive = true;
    if (search) query.$text = { $search: search };
    if (category) query.category = { $regex: category, $options: 'i' };
    if (dimension) query.dimension = dimension;

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({
      products: products.map(serializeDoc),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error('Get products error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/products — Admin: create product
export async function POST(request) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const body = await request.json();
    const { name, sku, category, description, dimension, basePrice, stockQuantity, minOrderQty } = body;

    if (!name || !sku || !dimension || basePrice === undefined) {
      return NextResponse.json({ error: 'name, sku, dimension, and basePrice are required' }, { status: 400 });
    }

    const baseUnit = BASE_UNITS[dimension];
    if (!baseUnit) {
      return NextResponse.json({ error: 'Invalid dimension' }, { status: 400 });
    }

    const product = await Product.create({
      name,
      sku: sku.toUpperCase(),
      category: category || 'General',
      description: description || '',
      dimension,
      baseUnit,
      basePrice,
      stockQuantity: stockQuantity || 0,
      minOrderQty: minOrderQty || 1,
      createdBy: user._id,
    });

    return NextResponse.json({ product: serializeDoc(product) }, { status: 201 });
  } catch (err) {
    if (err.code === 11000) {
      return NextResponse.json({ error: 'SKU already exists' }, { status: 409 });
    }
    console.error('Create product error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
