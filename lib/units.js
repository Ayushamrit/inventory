/**
 * Unit Conversion Utility
 *
 * Internal Storage Strategy:
 *   Weight  -> base unit: grams (g)
 *   Volume  -> base unit: milliliters (mL)
 *   Count   -> base unit: unit
 *
 * All quantities stored in DB are in base units.
 * All prices stored in DB are price-per-base-unit in INR.
 */

export const DIMENSIONS = {
  weight: 'weight',
  volume: 'volume',
  count: 'count',
};

export const UNITS = {
  // Weight (base: g)
  g:  { label: 'Grams (g)',       dimension: 'weight', toBase: 1,      symbol: 'g' },
  kg: { label: 'Kilograms (kg)',  dimension: 'weight', toBase: 1000,   symbol: 'kg' },
  // Volume (base: mL)
  mL: { label: 'Milliliters (mL)',dimension: 'volume', toBase: 1,      symbol: 'mL' },
  L:  { label: 'Liters (L)',      dimension: 'volume', toBase: 1000,   symbol: 'L' },
  // Count (base: unit)
  unit: { label: 'Units (pcs)',   dimension: 'count',  toBase: 1,      symbol: 'unit' },
};

export const BASE_UNITS = {
  weight: 'g',
  volume: 'mL',
  count: 'unit',
};

/** Get all units valid for a given dimension */
export function getUnitsForDimension(dimension) {
  return Object.entries(UNITS)
    .filter(([, u]) => u.dimension === dimension)
    .map(([key, u]) => ({ key, ...u }));
}

/** Convert qty from fromUnit -> base unit */
export function toBaseQty(qty, fromUnit) {
  const factor = UNITS[fromUnit]?.toBase ?? 1;
  return parseFloat(qty) * factor;
}

/** Convert qty from base unit -> toUnit */
export function fromBaseQty(baseQty, toUnit) {
  const factor = UNITS[toUnit]?.toBase ?? 1;
  return parseFloat(baseQty) / factor;
}

/**
 * Calculate price per ordered unit given base price (price per base unit)
 * e.g. basePrice = 5 INR/g, orderedUnit = kg => pricePerUnit = 5000 INR/kg
 */
export function pricePerUnit(basePricePerBaseUnit, orderedUnit) {
  const factor = UNITS[orderedUnit]?.toBase ?? 1;
  return parseFloat(basePricePerBaseUnit) * factor;
}

/** Calculate line total */
export function lineTotal(qty, unit, basePricePerBaseUnit) {
  const baseQty = toBaseQty(qty, unit);
  return baseQty * parseFloat(basePricePerBaseUnit);
}

/** Format INR */
export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}

/** Format quantity with unit symbol */
export function formatQty(qty, unit) {
  const precision = ['g', 'mL'].includes(unit) ? 2 : 4;
  return `${parseFloat(qty).toFixed(precision)} ${UNITS[unit]?.symbol ?? unit}`;
}
