import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import Product from '@/models/Product';
import Order from '@/models/Order';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';

export async function GET(request) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const [totalUsers, totalProducts, totalOrders, pendingOrders, recentOrders] = await Promise.all([
      User.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true }),
      Order.countDocuments({}),
      Order.countDocuments({ status: 'pending' }),
      Order.find({}).populate('placedBy', 'name').sort({ createdAt: -1 }).limit(5),
    ]);

    return NextResponse.json({
      totalUsers,
      totalProducts,
      totalOrders,
      pendingOrders,
      recentOrders: recentOrders.map(serializeDoc),
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
