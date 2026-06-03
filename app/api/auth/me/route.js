import { NextResponse } from 'next/server';
import { requireAuth, serializeDoc } from '@/lib/apiHelpers';

export async function GET(request) {
  const { user, error } = await requireAuth(request);
  if (error) return error;
  return NextResponse.json({ user: serializeDoc(user) });
}
