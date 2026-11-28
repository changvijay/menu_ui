import { lazy, Suspense } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { AdminProvider } from './context/AdminContext'
import { CartProvider } from './context/CartContext'
import { OrderNotificationProvider } from './context/OrderNotificationContext'
import { AdminGuard } from './components/admin/AdminGuard'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import AuthCallback from './pages/AuthCallback'

// Everything except the menu (Home) and the login callback is split into its own chunk,
// so the first visit only downloads what the menu needs (leaflet/recharts/admin load on demand).
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Checkout = lazy(() => import('./pages/Checkout'))
const ViewOrders = lazy(() => import('./pages/ViewOrders'))
const Profile = lazy(() => import('./pages/Profile'))
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const IngredientsPage = lazy(() => import('./pages/admin/IngredientsPage'))
const AllergensPage = lazy(() => import('./pages/admin/AllergensPage'))
const CategoriesPage = lazy(() => import('./pages/admin/CategoriesPage'))
const FoodItemsPage = lazy(() => import('./pages/admin/FoodItemsPage'))
const CashFlowPage = lazy(() => import('./pages/admin/CashFlowPage'))
const CafeTablesPage = lazy(() => import('./pages/admin/CafeTablesPage'))
const InventoryPage = lazy(() => import('./pages/admin/InventoryPage'))
const UsersPage = lazy(() => import('./pages/admin/UsersPage'))
const BusinessDashboardPage = lazy(() => import('./pages/admin/BusinessDashboardPage'))
const PromotionsPage = lazy(() => import('./pages/admin/PromotionsPage'))
const UpdateAboutPage = lazy(() => import('./pages/admin/UpdateAboutPage'))

const PageFallback = () => (
  <div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-busy="true">
    <div className="animate-spin" style={{ width: 36, height: 36, borderRadius: '50%', border: '3px solid #E4DDD2', borderTopColor: '#C97B2B' }} />
  </div>
)
import Pixel from './components/mascot/Pixel'
import './App.css'

function App() {
  return (
    <AuthProvider>
      <AdminProvider>
        <CartProvider>
          <OrderNotificationProvider>
            <Router>
              <div className="min-h-screen">
                <Routes>
                  {/* Public routes with navbar */}
                  <Route
                    path="*"
                    element={
                      <>
                        <Navbar />
                        <Suspense fallback={<PageFallback />}>
                        <Routes>
                          <Route path="/" element={<Home />} />
                          <Route path="/about" element={<About />} />
                          <Route path="/contact" element={<Contact />} />
                          <Route path="/checkout" element={<Checkout />} />
                          <Route path="/orders" element={<ViewOrders />} />
                          <Route path="/profile" element={<Profile />} />
                          <Route path="/auth/callback" element={<AuthCallback />} />
                          <Route path="/:tableNumber" element={<Home />} />
                        </Routes>
                        </Suspense>
                      </>
                    }
                  />

                  {/* Admin routes - protected with AdminGuard and custom layout */}
                  <Route
                    path="/admin/*"
                    element={
                      <AdminGuard>
                        <Suspense fallback={<PageFallback />}>
                        <AdminLayout>
                          {/* Inner boundary: switching admin pages keeps the sidebar visible */}
                          <Suspense fallback={<PageFallback />}>
                          <Routes>
                            <Route path="ingredients" element={<IngredientsPage />} />
                            <Route path="allergens" element={<AllergensPage />} />
                            <Route path="categories" element={<CategoriesPage />} />
                            <Route path="food-items" element={<FoodItemsPage />} />
                            {/* Operations routes */}
                            <Route path="cash-flow" element={<CashFlowPage />} />
                            <Route path="cafe-tables" element={<CafeTablesPage />} />
                            <Route path="inventory" element={<InventoryPage />} />
                            {/* User management routes */}
                            <Route path="users" element={<UsersPage />} />
                            <Route path="dashboard" element={<BusinessDashboardPage />} />
                            <Route path="promotions" element={<PromotionsPage />} />
                            <Route path="update-about" element={<UpdateAboutPage />} />
                            <Route path="" element={<IngredientsPage />} />
                          </Routes>
                          </Suspense>
                        </AdminLayout>
                        </Suspense>
                      </AdminGuard>
                    }
                  />
                </Routes>
                <Pixel />
              </div>
            </Router>
          </OrderNotificationProvider>
        </CartProvider>
      </AdminProvider>
    </AuthProvider>
  )
}

export default App
