import { verifyToken, getTokenFromRequest } from '@/lib/auth';
import dbConnect from '@/lib/db';
import User from '@/models/User';
import { NextResponse } from 'next/server';

/**
 * Middleware helper: authenticate and optionally check role.
 * Returns { user } on success, or a NextResponse 401/403 on failure.
 */
export async function requireAuth(request, allowedRoles = []) {
  const token = getTokenFromRequest(request);
  if (!token) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const payload = await verifyToken(token);
  if (!payload) {
    return { error: NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 }) };
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(payload.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  await dbConnect();
  const user = await User.findById(payload.userId).select('-passwordHash');
  if (!user || !user.isActive) {
    return { error: NextResponse.json({ error: 'User not found or inactive' }, { status: 401 }) };
  }

  return { user };
}

/** Serialize Decimal128 and ObjectId fields for JSON response */
export function serializeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };

  function walk(val) {
    if (val === null || val === undefined) return val;
    if (val._bsontype === 'Decimal128') return parseFloat(val.toString());
    if (val._bsontype === 'ObjectId' || val instanceof Object && val.constructor?.name === 'ObjectId') {
      return val.toString();
    }
    if (Array.isArray(val)) return val.map(walk);
    if (typeof val === 'object' && val !== null) {
      const out = {};
      for (const k of Object.keys(val)) {
        out[k] = walk(val[k]);
      }
      return out;
    }
    return val;
  }

  return walk(obj);
}
