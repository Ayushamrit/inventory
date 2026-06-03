import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { ToastContainer } from '@/components/Toast';

export const metadata = {
  title: 'AasaMedChem — Inventory & Order Management',
  description: 'Professional pharmaceutical inventory and order management system with unit conversion, quotation flow, and role-based access.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CartProvider>
            {children}
            <ToastContainer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
