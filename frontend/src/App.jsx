import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import CartProvider from './context/CartContext';
import { NotificationsProvider } from './context/NotificationsContext';
import PublicLayout from './Components/PublicLayout';
import ScrollToTop from './Components/ScrollToTop';
import ProtectedRoute from './Components/ProtectedRoute';
import Home from './Pages/Home';
import About from './Pages/About';
import Services from './Pages/Services';
import Shop from './Pages/Shop';
import ProductDetails from './Pages/ProductDetails';
import Projects from './Pages/Projects';
import Contacts from './Pages/Contacts';
import Login from './Pages/Login';
import Register from './Pages/Register';
import ForgotPassword from './Pages/ForgotPassword';
import ResetPassword from './Pages/ResetPassword';
import AdminDashboard from './Pages/AdminDashboard';
import AdminProjectCreate from './Pages/AdminProjectCreate';
import AdminProjectList from './Pages/AdminProjectList';
import AdminUserCreate from './Pages/AdminUserCreate';
import AdminUserList from './Pages/AdminUserList';
import AdminInquiryList from './Pages/AdminInquiryList';
import AdminOrderList from './Pages/AdminOrderList';
import AdminSettings from './Pages/AdminSettings';
import OrderDetail from './Pages/OrderDetail';
import AdminProductList from './Pages/AdminProductList';
import AdminProductForm from './Pages/AdminProductForm';
import AdminTeamList from './Pages/AdminTeamList';
import AdminTeamForm from './Pages/AdminTeamForm';
import Cart from './Pages/Cart';
import ProfileSettings from './Pages/ProfileSettings';
import Checkout from './Pages/Checkout';
import CustomerDashboard from './Pages/CustomerDashboard';
import TechnicianDashboard from './Pages/TechnicianDashboard';
import TechnicianProjects from './Pages/TechnicianProjects';
import TechnicianProjectDetail from './Pages/TechnicianProjectDetail';

function App(){
  return(
    <AuthProvider>
      <CartProvider>
      <NotificationsProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/products" element={<Shop />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/contact" element={<Contacts />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfileSettings />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/projects/create" element={<AdminProjectCreate />} />
          <Route path="/admin/projects" element={<AdminProjectList />} />
          <Route path="/admin/users" element={<AdminUserList />} />
          <Route path="/admin/users/create" element={<AdminUserCreate />} />
          <Route path="/admin/inquiries" element={<AdminInquiryList />} />
          <Route path="/admin/orders" element={<AdminOrderList />} />
          <Route path="/admin/products" element={<AdminProductList />} />
          <Route path="/admin/products/create" element={<AdminProductForm />} />
          <Route path="/admin/products/edit/:id" element={<AdminProductForm />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/team" element={<AdminTeamList />} />
          <Route path="/admin/team/create" element={<AdminTeamForm />} />
          <Route path="/admin/team/edit/:id" element={<AdminTeamForm />} />
        </Route>
        <Route element={<ProtectedRoute roles={['admin', 'customer', 'technician']} />}>
          <Route path="/orders/:id" element={<OrderDetail />} />
        </Route>
        <Route element={<ProtectedRoute roles={['technician']} />}>
          <Route path="/technician" element={<TechnicianDashboard />} />
          <Route path="/technician/projects" element={<TechnicianProjects />} />
          <Route path="/technician/projects/:id" element={<TechnicianProjectDetail />} />
        </Route>
        <Route element={<ProtectedRoute roles={['customer']} />}>
          <Route path="/customer" element={<CustomerDashboard />} />
        </Route>
        <Route element={<ProtectedRoute roles={['customer', 'technician']} />}>
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </NotificationsProvider>
      </CartProvider>
    </AuthProvider>
  )
}

export default App;

