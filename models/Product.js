import mongoose from 'mongoose';

/**
 * Product Model
 *
 * Storage Strategy:
 *   - dimension: 'weight' | 'volume' | 'count'
 *   - baseUnit: always stored as the smallest unit (g, mL, or unit)
 *   - basePrice: price per 1 baseUnit in INR, stored as Decimal128 for precision
 *   - stockQuantity: in baseUnit, Decimal128
 *   - All conversions happen in lib/units.js before display or calculation
 */
const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    category: { type: String, trim: true, default: 'General' },
    description: { type: String, trim: true, default: '' },
    dimension: {
      type: String,
      enum: ['weight', 'volume', 'count'],
      required: true,
    },
    // Internal base unit (g | mL | unit)
    baseUnit: { type: String, required: true },
    // Price per 1 baseUnit in INR — Decimal128 for high precision
    basePrice: { type: mongoose.Schema.Types.Decimal128, required: true },
    // Stock in baseUnit — Decimal128 for large/precise values
    stockQuantity: { type: mongoose.Schema.Types.Decimal128, default: 0 },
    // Minimum order quantity in baseUnit
    minOrderQty: { type: mongoose.Schema.Types.Decimal128, default: 1 },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

ProductSchema.index({ name: 'text', category: 'text', sku: 'text' });
ProductSchema.index({ category: 1 });
ProductSchema.index({ isActive: 1 });

export default mongoose.models.Product || mongoose.model('Product', ProductSchema);
