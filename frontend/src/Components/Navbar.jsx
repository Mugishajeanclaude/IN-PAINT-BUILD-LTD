import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Container from "./ui/Container";
import Button from "./ui/Button";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/CartContext";
import ProfileMenu from "./ProfileMenu";
import ThemeToggle from "./ThemeToggle";
import { useNotifications } from "../context/useNotifications";
import { dashboardPath } from "../utils/roles";

const navLinks = [
  { label: "Home", to: "/" },
  { label: "About Us", to: "/about" },
  { label: "Services", to: "/services" },
  { label: "Products", to: "/products" },
  { label: "Projects", to: "/projects" },
  { label: "Contact Us", to: "/contact" },
];

function CartButton() {
  const { cartCount, openCart } = useCart();
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
      className="relative inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-sm transition-colors hover:bg-navy-50"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 3h2l2.4 12.4A2 2 0 0 0 9.36 17h7.28a2 2 0 0 0 1.96-1.6L20.5 7H6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="10" cy="21" r="1" />
        <circle cx="18" cy="21" r="1" />
      </svg>
      <span className="hidden sm:inline">Cart</span>
      {cartCount > 0 && (
        <span key={cartCount} className="animate-scale-in-center absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[11px] font-bold text-white shadow-sm">
          {cartCount}
        </span>
      )}
    </button>
  );
}

function navClass({ isActive }) {
  return `block rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
    isActive ? "bg-navy-900 text-white shadow-sm" : "text-ink-muted hover:bg-navy-50 hover:text-navy-900"
  }`;
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const notify = useNotifications();
  const navigate = useNavigate();

  async function handleSignOut() {
    await logout();
    notify.info("You have been signed out.", "Signed out");
    setMenuOpen(false);
    navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/85 backdrop-blur-md">
      <Container className="flex items-center justify-between gap-4 py-3">
        <Link to="/" onClick={() => setMenuOpen(false)} aria-label="IN Paint & Build Ltd — Home" className="shrink-0">
          <img src="/logo.png" alt="IN Paint & Build Ltd" className="h-12 w-auto rounded-lg bg-white p-1 object-contain dark:bg-[#ffffff] sm:h-14" />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          <nav aria-label="Main navigation" className="flex items-center gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={navClass}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-3 flex items-center gap-2 border-l border-line pl-4">
            <CartButton />
            <ThemeToggle />
            {user ? (
              <ProfileMenu />
            ) : (
              <>
                <Button as={Link} to="/login" variant="ghost" size="sm">
                  Sign In
                </Button>
                <Button as={Link} to="/register" variant="accent" size="sm">
                  Register
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <CartButton />
          <ThemeToggle />
          {user && <ProfileMenu />}
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-sm"
          >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
            )}
          </svg>
            Menu
          </button>
        </div>
      </Container>

      {menuOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="border-t border-line bg-white lg:hidden">
          <Container className="flex flex-col gap-1 py-3">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={navClass}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3">
              {user ? (
                <>
                  <Button as={Link} to={dashboardPath(user.role)} variant="outline" onClick={() => setMenuOpen(false)}>
                    Dashboard
                  </Button>
                  <Button as={Link} to="/profile" variant="outline" onClick={() => setMenuOpen(false)}>
                    Profile settings
                  </Button>
                  <Button type="button" variant="ghost" onClick={handleSignOut}>
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Button as={Link} to="/login" variant="outline" onClick={() => setMenuOpen(false)}>
                    Sign In
                  </Button>
                  <Button as={Link} to="/register" variant="accent" onClick={() => setMenuOpen(false)}>
                    Register
                  </Button>
                </>
              )}
            </div>
          </Container>
        </nav>
      )}
    </header>
  )
}

export default Navbar;
