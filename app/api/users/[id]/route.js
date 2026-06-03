import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';

// DELETE /api/users/[id] — Admin: deactivate user
export async function DELETE(request, { params }) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const { id } = await params;

    if (id === user._id.toString()) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
    }

    const target = await User.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ message: 'User deactivated', user: serializeDoc(target) });
  } catch (err) {
    console.error('Delete user error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// PATCH /api/users/[id] — Admin: update user
export async function PATCH(request, { params }) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();

    const allowed = ['name', 'isActive', 'role'];
    const updates = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updates[key] = body[key];
    }

    const updated = await User.findByIdAndUpdate(id, updates, { new: true }).select('-passwordHash');
    if (!updated) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ user: serializeDoc(updated) });
  } catch (err) {
    console.error('Update user error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
