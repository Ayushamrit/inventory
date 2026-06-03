import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Product from '@/models/Product';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';
import { BASE_UNITS } from '@/lib/units';

// GET /api/products/[id]
export async function GET(request, { params }) {
  try {
    await dbConnect();
    const { id } = await params;
    const product = await Product.findById(id).populate('createdBy', 'name email');
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    return NextResponse.json({ product: serializeDoc(product) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// PUT /api/products/[id] — Admin: update product
export async function PUT(request, { params }) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();

    const allowed = ['name', 'sku', 'category', 'description', 'basePrice', 'stockQuantity', 'minOrderQty', 'isActive'];
    const updates = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updates[key] = body[key];
    }

    // If dimension changes, update baseUnit too
    if (body.dimension) {
      updates.dimension = body.dimension;
      updates.baseUnit = BASE_UNITS[body.dimension];
    }

    const product = await Product.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

    return NextResponse.json({ product: serializeDoc(product) });
  } catch (err) {
    if (err.code === 11000) return NextResponse.json({ error: 'SKU already exists' }, { status: 409 });
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// DELETE /api/products/[id] — Admin: soft delete
export async function DELETE(request, { params }) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const { id } = await params;
    const product = await Product.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    return NextResponse.json({ message: 'Product deactivated', product: serializeDoc(product) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
