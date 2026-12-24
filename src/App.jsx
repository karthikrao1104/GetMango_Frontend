import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout.jsx'
import { ManageLayout } from './components/ManageLayout.jsx'
import { ManageRoute } from './components/ManageRoute.jsx'
import { ProtectedRoute } from './components/ProtectedRoute.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { StoreProvider } from './context/StoreContext.jsx'
import { AccountPage } from './pages/AccountPage.jsx'
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from './pages/AuthPages.jsx'
import { CartPage } from './pages/CartPage.jsx'
import { CheckoutPage } from './pages/CheckoutPage.jsx'
import { FarmPage } from './pages/FarmPage.jsx'
import { HelpPage } from './pages/HelpPage.jsx'
import { HomePage } from './pages/HomePage.jsx'
import { ManageCatalogPage } from './pages/manage/ManageCatalogPage.jsx'
import { ManageCustomersPage } from './pages/manage/ManageCustomersPage.jsx'
import { ManageOrderDetailPage } from './pages/manage/ManageOrderDetailPage.jsx'
import { ManageOrdersPage } from './pages/manage/ManageOrdersPage.jsx'
import { ManageOverviewPage } from './pages/manage/ManageOverviewPage.jsx'
import { ManageSettingsPage } from './pages/manage/ManageSettingsPage.jsx'
import { ManageTeamPage } from './pages/manage/ManageTeamPage.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.jsx'
import { OrdersPage } from './pages/OrdersPage.jsx'
import { ProductPage } from './pages/ProductPage.jsx'
import { ShopPage } from './pages/ShopPage.jsx'

export function AppRoutes() {
  return (
    <Routes>
      {/* Dedicated modern React Console for Super Admin & Manager */}
      <Route
        path="/manage"
        element={
          <ManageRoute>
            <ManageLayout>
              <ManageOverviewPage />
            </ManageLayout>
          </ManageRoute>
        }
      />
      <Route
        path="/manage/orders"
        element={
          <ManageRoute>
            <ManageLayout>
              <ManageOrdersPage />
            </ManageLayout>
          </ManageRoute>
        }
      />
      <Route
        path="/manage/orders/:reference"
        element={
          <ManageRoute>
            <ManageLayout>
              <ManageOrderDetailPage />
            </ManageLayout>
          </ManageRoute>
        }
      />
      <Route
        path="/manage/customers"
        element={
          <ManageRoute requirePerm="can_view_customers">
            <ManageLayout>
              <ManageCustomersPage />
            </ManageLayout>
          </ManageRoute>
        }
      />
      <Route
        path="/manage/catalog"
        element={
          <ManageRoute requirePerm="can_manage_catalog">
            <ManageLayout>
              <ManageCatalogPage />
            </ManageLayout>
          </ManageRoute>
        }
      />
      <Route
        path="/manage/settings"
        element={
          <ManageRoute requireAdmin>
            <ManageLayout>
              <ManageSettingsPage />
            </ManageLayout>
          </ManageRoute>
        }
      />
      <Route
        path="/manage/team"
        element={
          <ManageRoute requireAdmin>
            <ManageLayout>
              <ManageTeamPage />
            </ManageLayout>
          </ManageRoute>
        }
      />

      {/* Customer storefront */}
      <Route
        path="/*"
        element={
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/mangoes/:slug" element={<ProductPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders"
                element={
                  <ProtectedRoute>
                    <OrdersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/orders/:reference"
                element={
                  <ProtectedRoute>
                    <OrderConfirmationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/account"
                element={
                  <ProtectedRoute>
                    <AccountPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/our-farm" element={<FarmPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        }
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
          </CartProvider>
        </AuthProvider>
      </StoreProvider>
    </BrowserRouter>
  )
}
