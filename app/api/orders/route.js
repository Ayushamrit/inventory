import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import Order from '@/models/Order';
import Product from '@/models/Product';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';
import { toBaseQty, pricePerUnit, lineTotal, UNITS } from '@/lib/units';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

// GET /api/orders — Admin: all orders; Seller: own orders
export async function GET(request) {
  const { user, error } = await requireAuth(request);
  if (error) return error;

  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const type = searchParams.get('type') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const query = {};
    if (user.role !== 'admin') query.placedBy = user._id;
    if (status) query.status = status;
    if (type) query.type = type;

    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('placedBy', 'name email')
      .populate('items.product', 'name sku')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({
      orders: orders.map(serializeDoc),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error('Get orders error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/orders — Seller: place quotation or order
export async function POST(request) {
  const { user, error } = await requireAuth(request, ['seller', 'admin']);
  if (error) return error;

  try {
    await dbConnect();
    const body = await request.json();
    const { items, type = 'order', notes = '' } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Order must have at least one item' }, { status: 400 });
    }

    let subtotalAcc = 0;
    const orderItems = [];

    for (const item of items) {
      const { productId, orderedUnit, orderedQty } = item;

      if (!productId || !orderedUnit || !orderedQty || orderedQty <= 0) {
        return NextResponse.json({ error: 'Each item needs productId, orderedUnit, and orderedQty > 0' }, { status: 400 });
      }

      if (!UNITS[orderedUnit]) {
        return NextResponse.json({ error: `Invalid unit: ${orderedUnit}` }, { status: 400 });
      }

      const product = await Product.findById(productId);
      if (!product || !product.isActive) {
        return NextResponse.json({ error: `Product not found or inactive: ${productId}` }, { status: 404 });
      }

      // Validate unit dimension matches product dimension
      if (UNITS[orderedUnit].dimension !== product.dimension) {
        return NextResponse.json({
          error: `Unit ${orderedUnit} is not valid for product dimension ${product.dimension}`,
        }, { status: 400 });
      }

      const basePriceNum = parseFloat(product.basePrice.toString());
      const baseQtyNum = toBaseQty(orderedQty, orderedUnit);
      const unitPriceNum = pricePerUnit(basePriceNum, orderedUnit);
      const lineTotalNum = baseQtyNum * basePriceNum;

      subtotalAcc += lineTotalNum;

      orderItems.push({
        product: product._id,
        productSnapshot: {
          name: product.name,
          sku: product.sku,
          baseUnit: product.baseUnit,
          basePrice: product.basePrice,
          category: product.category,
        },
        orderedUnit,
        orderedQty: mongoose.Types.Decimal128.fromString(String(orderedQty)),
        baseQty: mongoose.Types.Decimal128.fromString(String(baseQtyNum)),
        unitPrice: mongoose.Types.Decimal128.fromString(String(unitPriceNum)),
        lineTotal: mongoose.Types.Decimal128.fromString(String(lineTotalNum)),
      });
    }

    const order = await Order.create({
      type,
      placedBy: user._id,
      items: orderItems,
      subtotal: mongoose.Types.Decimal128.fromString(String(subtotalAcc)),
      notes,
    });

    return NextResponse.json({ order: serializeDoc(order) }, { status: 201 });
  } catch (err) {
    console.error('Create order error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
