import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { UIProvider } from './context/UIContext';
import Navbar from './components/Navbar';
import CartDrawer from './components/CartDrawer';
import ProtectedRoute from './components/ProtectedRoute';
import StorePage from './pages/StorePage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ShippingPage from './pages/ShippingPage';
import CheckoutPage from './pages/CheckoutPage';
import SuccessPage from './pages/SuccessPage';
import AccountPage from './pages/AccountPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import './App.css';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <UIProvider>
          <div className="app-shell">
            <Navbar />
            <main className="app-content">
              <Routes>
                {/* Store is public - guests can browse, they just get sent to
                    sign up if they try to add anything to a cart. */}
                <Route path="/" element={<StorePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-email/:token" element={<VerifyEmailPage />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/shipping" element={<ShippingPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/success/:confirmationNumber" element={<SuccessPage />} />
                  <Route path="/account" element={<AccountPage />} />
                  <Route path="/orders" element={<OrderHistoryPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <CartDrawer />
          </div>
        </UIProvider>
      </CartProvider>
    </AuthProvider>
  );
}
