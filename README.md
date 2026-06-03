# AasaMedChem — Inventory & Order Management System

A full-stack pharmaceutical inventory and order management system built for the AasaMedChem hackathon assignment.

---

## 🔗 Live Demo
> Deploy to Vercel and add link here.

**Demo Credentials:**
| Role | Email | Password |
|---|---|---|
| Admin | admin@aasamed.com | admin123 |
| Seller | seller@aasamed.com | seller123 |

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router) |
| **Database** | MongoDB with Mongoose |
| **Auth** | JWT via `jose` + `bcryptjs` |
| **Styling** | Vanilla CSS (custom dark design system) |
| **Deployment** | Vercel (frontend + API routes) |

---

## 🏗 High-Level System Design

```
Browser (React Client)
    │
    ├── /login                → AuthContext (JWT stored in localStorage)
    ├── /admin/*              → Admin pages (role-guarded)
    └── /seller/*             → Seller pages (role-guarded)
         │
         ▼
Next.js API Routes (/app/api/*)
    │   ├── /api/auth/login   → bcrypt verify → sign JWT
    │   ├── /api/auth/me      → verify JWT → return user
    │   ├── /api/products     → CRUD (admin) / read (seller)
    │   ├── /api/orders       → place (seller) / manage (admin)
    │   ├── /api/users        → admin-only user management
    │   ├── /api/dashboard    → aggregated stats
    │   └── /api/seed         → seed demo data
         │
         ▼
MongoDB (via Mongoose)
    ├── users        collection
    ├── products     collection
    └── orders       collection
```

---

## 🗄 Database Schema

### `users` Collection
```js
{
  _id:          ObjectId,
  name:         String,
  email:        String (unique, indexed),
  passwordHash: String (bcrypt, 12 rounds),
  role:         "admin" | "seller",
  isActive:     Boolean,
  createdAt:    Date,
  updatedAt:    Date
}
```

### `products` Collection
```js
{
  _id:           ObjectId,
  name:          String,
  sku:           String (unique, uppercase),
  category:      String,
  description:   String,
  dimension:     "weight" | "volume" | "count",
  baseUnit:      "g" | "mL" | "unit",          // internal storage unit
  basePrice:     Decimal128,                    // INR per baseUnit
  stockQuantity: Decimal128,                    // in baseUnit
  minOrderQty:   Decimal128,                    // in baseUnit
  isActive:      Boolean,
  createdBy:     ObjectId → users,
  createdAt:     Date, updatedAt: Date
}
```

### `orders` Collection
```js
{
  _id:         ObjectId,
  orderNumber: String (auto: ORD-00001 / QT-00001),
  type:        "order" | "quotation",
  placedBy:    ObjectId → users,
  status:      "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled",
  items: [{
    product:         ObjectId → products,
    productSnapshot: { name, sku, baseUnit, basePrice, category }, // snapshot at order time
    orderedUnit:     String,      // unit chosen by seller
    orderedQty:      Decimal128,  // quantity in orderedUnit
    baseQty:         Decimal128,  // converted to baseUnit
    unitPrice:       Decimal128,  // INR per orderedUnit
    lineTotal:       Decimal128,  // orderedQty × unitPrice
  }],
  subtotal:    Decimal128,
  notes:       String,
  createdAt:   Date, updatedAt: Date
}
```

---

## 📐 Unit Storage & Conversion Strategy

### Internal Base Units
| Dimension | Base Unit | Display Units |
|---|---|---|
| Weight | `g` (grams) | g, kg |
| Volume | `mL` (millilitres) | mL, L |
| Count  | `unit` | unit |

**All quantities in the database are stored in base units.**

### Conversion Factors (`lib/units.js`)
```js
const UNITS = {
  g:    { toBase: 1,    dimension: 'weight' },  // base
  kg:   { toBase: 1000, dimension: 'weight' },  // 1 kg = 1000 g
  mL:   { toBase: 1,    dimension: 'volume' },  // base
  L:    { toBase: 1000, dimension: 'volume' },  // 1 L = 1000 mL
  unit: { toBase: 1,    dimension: 'count'  },  // base
};
```

### Where Conversions Are Applied
1. **Order placement (`/api/orders` POST):**
   - `baseQty = orderedQty × UNITS[orderedUnit].toBase`
   - `unitPrice = basePrice × UNITS[orderedUnit].toBase`
   - `lineTotal = baseQty × basePrice`
2. **Frontend cart (`context/CartContext.js`):**
   - Live price recalculation on every qty/unit change
3. **Product display (`app/seller/browse/page.js`):**
   - Shows equivalent prices in all valid units

### Data Types — Why `Decimal128`?
- `Decimal128` provides **28 significant digits** of decimal precision
- Avoids IEEE-754 floating-point rounding errors common with `Number`
- Critical for pharmaceutical quantities (e.g., `0.001 g` = `1 mg`) and INR prices
- Serialized to `parseFloat` strings on API responses for JSON compatibility

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://localhost:27017`) **or** a MongoDB Atlas URI

### Steps

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd aasamed

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env.local
# Edit .env.local and set your MONGODB_URI

# 4. Run development server
npm run dev

# 5. Seed the database (open in browser or use curl)
# Visit: http://localhost:3000/api/seed
# This creates admin + seller accounts and 8 sample products

# 6. Open the app
# http://localhost:3000
```

---

## ☁ Deploying to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
#   MONGODB_URI  = your MongoDB Atlas connection string
#   JWT_SECRET   = a long random secret string
```

Or connect your GitHub repo to Vercel for automatic deployments.

**Important:** Use MongoDB Atlas (not localhost) for production — Vercel is serverless.

---

## 🔐 Authentication & Roles

- JWT tokens signed with `jose` (Edge-compatible)
- Tokens stored in `localStorage`, sent as `Authorization: Bearer <token>`
- Two roles:
  - **Admin**: full CRUD on products, users; view/manage all orders
  - **Seller**: browse products, place orders/quotations, view own orders
- Route protection: layout components check role and redirect unauthorized users

---

## 📋 How to Use

### Admin Panel

1. Log in as `admin@aasamed.com` / `admin123`
2. **Dashboard** — view stats and recent orders
3. **Products** — create/edit/deactivate products; set base price in INR per base unit
4. **Orders & Quotations** — view all orders, update statuses, inspect unit conversion details
5. **Users** — create seller accounts, activate/deactivate users

### Seller Portal

1. Log in as `seller@aasamed.com` / `seller123`
2. **Browse** — search & filter products; prices shown in all available units
3. Click **+ Add to Cart** on any product
4. Open the **Cart** (top-right) — change quantity & unit per item; see live INR totals
5. Choose **Order** or **Quotation**, add optional notes, click **Place**
6. **My Orders** — view history, click any row to see full detail with unit breakdown

---

## 📁 Project Structure

```
aasamed/
├── app/
│   ├── api/                  # Next.js API routes (backend)
│   │   ├── auth/login/
│   │   ├── auth/me/
│   │   ├── products/
│   │   ├── orders/
│   │   ├── users/
│   │   ├── dashboard/
│   │   └── seed/
│   ├── admin/                # Admin pages
│   │   ├── dashboard/
│   │   ├── products/
│   │   ├── orders/
│   │   └── users/
│   ├── seller/               # Seller pages
│   │   ├── browse/
│   │   └── orders/
│   ├── login/
│   ├── globals.css           # Full design system
│   ├── layout.js
│   └── page.js               # Root redirect
├── components/
│   ├── Sidebar.js
│   └── Toast.js
├── context/
│   ├── AuthContext.js
│   └── CartContext.js
├── lib/
│   ├── auth.js               # JWT helpers
│   ├── db.js                 # MongoDB connection
│   ├── units.js              # Unit conversion
│   └── apiHelpers.js         # Auth middleware + serializer
├── models/
│   ├── User.js
│   ├── Product.js
│   └── Order.js
├── .env.example
└── README.md
```
