import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import {
  clearCartItems,
  mergeCartItems,
  readCartItems,
  writeCartItems,
} from "../utils/cartStorage";

const CartContext = createContext({
  items: [], // { productId, slug, name, priceRwf, image, stockQty, quantity }
  addItem: (product) => {},
  removeItem: (productId) => {},
  updateQuantity: (productId, quantity) => {},
  clearCart: () => {},
  cartTotal: 0,
  cartCount: 0,
  isCartOpen: false,
  openCart: () => {},
  closeCart: () => {},
});

// Which cart is active: the signed-in user's own cart, or the guest cart.
// Carts are stored per identity (see utils/cartStorage) so one user's
// items never appear in another user's session on the same browser.
function identityOf(user) {
  const id = user?.id || user?._id;
  return id ? `user:${id}` : "guest";
}

// Quantity cap from product stock; null means "unknown, don't cap here"
// (the backend always validates stock when the order is placed).
function stockCap(itemOrProduct) {
  const qty = Number(itemOrProduct?.stockQty);
  return Number.isFinite(qty) && qty > 0 ? qty : null;
}

function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  // While auth is still resolving we don't know whose cart to show yet.
  const identity = authLoading ? null : identityOf(user);

  const [items, setItems] = useState([]);
  const [loadedIdentity, setLoadedIdentity] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const prevIdentityRef = useRef(null);

  // Load (or switch) the active cart whenever the signed-in user changes.
  // Logging in merges the guest cart into the account cart; logging out
  // falls back to the guest cart and leaves the account cart untouched.
  useEffect(() => {
    if (!identity) return;
    const prevIdentity = prevIdentityRef.current;
    let loaded = readCartItems(identity);
    if (prevIdentity === "guest" && identity.startsWith("user:")) {
      const guestItems = readCartItems("guest");
      if (guestItems.length) loaded = mergeCartItems(loaded, guestItems);
      clearCartItems("guest");
    }
    prevIdentityRef.current = identity;
    setItems(loaded);
    setLoadedIdentity(identity);
  }, [identity]);

  // Persist only after the active identity's cart has been loaded, so a
  // previous user's items can never be written into the next user's cart.
  useEffect(() => {
    if (!identity || loadedIdentity !== identity) return;
    writeCartItems(identity, items);
  }, [items, identity, loadedIdentity]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback((product) => {
    const cap = stockCap(product);
    setItems((prev) => {
      const exists = prev.find((item) => item.productId === product._id);
      if (exists) {
        if (cap !== null && exists.quantity >= cap) return prev;
        return prev.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: cap !== null ? Math.min(item.quantity + 1, cap) : item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product._id,
          slug: product.slug || "",
          name: product.name,
          priceRwf: product.priceRwf,
          image: product.images?.[0] || "",
          stockQty: cap,
          quantity: 1,
        },
      ];
    });
    // Deliberately do not open the drawer here: the navbar badge count
    // updates instead, and the shopper opens the cart when ready.
  }, []);

  const removeItem = useCallback((productId) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const cap = stockCap(item);
        return { ...item, quantity: cap !== null ? Math.min(quantity, cap) : quantity };
      })
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const cartTotal = items.reduce(
    (sum, item) => sum + item.priceRwf * item.quantity,
    0
  );
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const value = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      cartTotal,
      cartCount,
      isCartOpen,
      openCart,
      closeCart,
    }),
    [items, addItem, removeItem, updateQuantity, clearCart, cartTotal, cartCount, isCartOpen, openCart, closeCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export default CartProvider;
