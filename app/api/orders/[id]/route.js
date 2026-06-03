import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';

// GET /api/orders/[id]
export async function GET(request, { params }) {
  const { user, error } = await requireAuth(request);
  if (error) return error;

  try {
    await dbConnect();
    const { id } = await params;
    const order = await Order.findById(id)
      .populate('placedBy', 'name email')
      .populate('items.product', 'name sku dimension');

    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    // Sellers can only view their own orders
    if (user.role !== 'admin' && order.placedBy._id.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    return NextResponse.json({ order: serializeDoc(order) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// PATCH /api/orders/[id] — Admin: update status / notes
export async function PATCH(request, { params }) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();

    const allowed = ['status', 'notes'];
    const updates = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updates[key] = body[key];
    }

    const order = await Order.findByIdAndUpdate(id, updates, { new: true })
      .populate('placedBy', 'name email');

    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

    return NextResponse.json({ order: serializeDoc(order) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
