import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import Button from "./ui/Button";

const FALLBACK_IMAGE = "/enhanced/finished-home.jpg";

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

export default function CartDrawer() {
  const { items, removeItem, updateQuantity, cartTotal, cartCount, isCartOpen, closeCart } = useCart();

  useEffect(() => {
    if (!isCartOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") closeCart();
    }
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isCartOpen, closeCart]);

  return (
    <div
      aria-hidden={!isCartOpen}
      className={`fixed inset-0 z-[70] ${isCartOpen ? "" : "pointer-events-none"}`}
    >
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-navy-950/50 transition-opacity duration-300 dark:bg-black/60 ${isCartOpen ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute top-0 right-0 flex h-full w-full max-w-md flex-col bg-white shadow-lift transition-transform duration-300 ease-out ${isCartOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-extrabold text-navy-950">
            Your cart{" "}
            <span className="text-sm font-semibold text-ink-muted">
              ({cartCount} {cartCount === 1 ? "item" : "items"})
            </span>
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-navy-900 transition-colors hover:bg-navy-50"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-navy-900">
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 3h2l2.4 12.4A2 2 0 0 0 9.36 17h7.28a2 2 0 0 0 1.96-1.6L20.5 7H6" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="10" cy="21" r="1" />
                <circle cx="18" cy="21" r="1" />
              </svg>
            </span>
            <p className="font-bold text-navy-950">Your cart is empty</p>
            <p className="text-sm text-ink-muted">Add paints, tools or building materials to get started.</p>
            <Button as={Link} to="/products" variant="accent" onClick={closeCart}>
              Browse Products
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-line overflow-y-auto px-5">
              {items.map((item) => {
                const atStockCap = item.stockQty != null && item.quantity >= item.stockQty;
                return (
                  <li key={item.productId} className="flex gap-3 py-4">
                    <img
                      src={item.image || FALLBACK_IMAGE}
                      alt={item.name}
                      loading="lazy"
                      className="h-20 w-20 shrink-0 rounded-xl border border-line object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        {item.slug ? (
                          <Link
                            to={`/products/${item.slug}`}
                            onClick={closeCart}
                            className="line-clamp-2 text-sm font-bold text-navy-950 hover:text-orange-600"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <span className="line-clamp-2 text-sm font-bold text-navy-950">{item.name}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="shrink-0 rounded-md px-1.5 py-0.5 text-lg leading-none text-orange-600 hover:bg-orange-50"
                        >
                          ×
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-muted">{formatPrice(item.priceRwf)} each</p>
                      {atStockCap && (
                        <p className="mt-0.5 text-xs font-semibold text-orange-700">
                          Only {item.stockQty} available
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Decrease quantity of ${item.name}`}
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            className="h-8 w-8 px-0"
                          >
                            −
                          </Button>
                          <span className="w-6 text-center text-sm font-bold text-navy-950">{item.quantity}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Increase quantity of ${item.name}`}
                            disabled={atStockCap}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            className="h-8 w-8 px-0"
                          >
                            +
                          </Button>
                        </span>
                        <span className="text-sm font-extrabold text-navy-950">
                          {formatPrice(item.priceRwf * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-line px-5 py-4">
              <div className="flex items-center justify-between text-sm text-ink-muted">
                <span>Subtotal ({cartCount} {cartCount === 1 ? "item" : "items"})</span>
                <span className="text-base font-extrabold text-navy-950">{formatPrice(cartTotal)}</span>
              </div>
              <Button
                as={Link}
                to="/checkout"
                variant="accent"
                size="lg"
                className="mt-3 w-full"
                onClick={closeCart}
              >
                Checkout — {formatPrice(cartTotal)}
              </Button>
              <div className="mt-2 flex items-center justify-between">
                <Button as={Link} to="/cart" variant="ghost" size="sm" onClick={closeCart}>
                  View full cart
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={closeCart}>
                  Continue shopping
                </Button>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
