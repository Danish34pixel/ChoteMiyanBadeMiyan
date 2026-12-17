import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import { CartProvider } from './cart/CartContext.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import { OrderDetailPage, OrdersPage } from './pages/OrdersPages.jsx';
import PageLayout from './components/PageLayout.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import CategoryDetailsPage from './pages/CategoryDetailsPage.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProductDetailsPage from './pages/ProductDetailsPage.jsx';
import ProductListingPage from './pages/ProductListingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import { AboutPage, ContactPage, FaqPage, PrivacyPage, TermsPage } from './pages/InfoPages.jsx';
import Seo from './components/Seo.jsx';
import { useAuth } from './auth/AuthContext.jsx';
import { LoadingState } from './components/Feedback.jsx';

const AdminLayout = lazy(() => import('./admin/AdminLayout.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.jsx'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage.jsx'));
const AdminProductFormPage = lazy(() => import('./pages/admin/AdminProductFormPage.jsx'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage.jsx'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage.jsx'));

function ProtectedAdmin() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return (
    <>
      <Seo title="Admin" description="Store administration" noindex />
      <AdminLayout />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
      <Suspense fallback={<div className="page-shell inner-page"><LoadingState label="Loading" /></div>}>
      <Routes>
        <Route path="signup" element={<><Seo title="Create account" description="Create your account" noindex /><SignupPage /></>} />
        <Route path="login" element={<><Seo title="Sign in" description="Sign in to your account" noindex /><LoginPage /></>} />
        <Route
          path="admin/login"
          element={<Navigate to="/login" replace state={{ from: { pathname: '/admin' } }} />}
        />
        <Route path="admin" element={<ProtectedAdmin />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductFormPage />} />
          <Route path="products/:productId/edit" element={<AdminProductFormPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
        </Route>
        <Route element={<PageLayout />}>
          <Route index element={<HomePage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="categories/:slug" element={<CategoryDetailsPage />} />
          <Route path="products" element={<ProductListingPage />} />
          <Route path="products/:slug" element={<ProductDetailsPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:orderId" element={<OrderDetailPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="privacy-policy" element={<PrivacyPage />} />
          <Route path="terms-and-conditions" element={<TermsPage />} />
          <Route path="search" element={<ProductListingPage searchMode />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </Suspense>
      </CartProvider>
    </AuthProvider>
  );
}
