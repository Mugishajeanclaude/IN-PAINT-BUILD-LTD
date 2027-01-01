import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";

export default function PublicLayout() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col bg-muted">
      <Navbar />
      <main key={location.pathname} className="page-in flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  )
}
