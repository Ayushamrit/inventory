import mongoose from 'mongoose';

/**
 * Order Model
 *
 * Each item stores:
 *   - orderedUnit: unit the seller chose (kg, g, L, mL, unit)
 *   - orderedQty: quantity in that unit
 *   - baseQty: converted quantity in baseUnit (what's stored for inventory)
 *   - unitPrice: price per 1 orderedUnit in INR (= basePrice * conversionFactor)
 *   - lineTotal: orderedQty * unitPrice (in INR)
 *
 * productSnapshot captures price/unit at time of order to prevent drift.
 */

const OrderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productSnapshot: {
    name: String,
    sku: String,
    baseUnit: String,
    basePrice: mongoose.Schema.Types.Decimal128,
    category: String,
  },
  orderedUnit: { type: String, required: true },
  orderedQty: { type: mongoose.Schema.Types.Decimal128, required: true },
  baseQty: { type: mongoose.Schema.Types.Decimal128, required: true },
  unitPrice: { type: mongoose.Schema.Types.Decimal128, required: true },
  lineTotal: { type: mongoose.Schema.Types.Decimal128, required: true },
});

const OrderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    type: { type: String, enum: ['quotation', 'order'], default: 'order' },
    placedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    items: [OrderItemSchema],
    subtotal: { type: mongoose.Schema.Types.Decimal128, required: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

// Auto-generate order number before save
OrderSchema.pre('save', function (next) {
  if (!this.orderNumber) {
    const prefix = this.type === 'quotation' ? 'QT' : 'ORD';
    mongoose.models.Order.countDocuments()
      .then(count => {
        this.orderNumber = `${prefix}-${String(count + 1).padStart(5, '0')}`;
        next();
      })
      .catch(err => next(err));
  } else {
    next();
  }
});

OrderSchema.index({ placedBy: 1 });
OrderSchema.index({ status: 1 });
OrderSchema.index({ type: 1 });

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
