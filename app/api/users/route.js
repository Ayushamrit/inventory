import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';

// GET /api/users — Admin: list all users
export async function GET(request) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  const users = await User.find({}).select('-passwordHash').sort({ createdAt: -1 });
  return NextResponse.json({ users: users.map(serializeDoc) });
}

// POST /api/users — Admin: create a seller account
export async function POST(request) {
  const { user, error } = await requireAuth(request, ['admin']);
  if (error) return error;

  try {
    await dbConnect();
    const { name, email, password, role } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const newUser = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: role || 'seller',
    });

    return NextResponse.json({ user: serializeDoc(newUser) }, { status: 201 });
  } catch (err) {
    console.error('Create user error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
