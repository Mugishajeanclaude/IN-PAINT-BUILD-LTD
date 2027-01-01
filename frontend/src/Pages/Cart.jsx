import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { EmptyState } from "../Components/ui/States";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";

const FALLBACK_IMAGE = "/enhanced/finished-home.jpg";

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}

export default function Cart() {
  const { items, removeItem, updateQuantity, clearCart, cartTotal, cartCount } = useCart();

  if (items.length === 0) {
    return (
      <Container className="py-14 sm:py-20">
        <BackLink fallback="/products" label="Back to Products" />
        <section className="text-navy-950">
          <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Shopping Cart</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">Cart</h1>
        </section>
        <div className="mt-10">
          <EmptyState
            title="Your cart is empty"
            description="Browse products and add items to your cart."
            action={
              <Button as={Link} to="/products" variant="accent">
                Browse Products
              </Button>
            }
          />
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-14 sm:py-20">
      <BackLink fallback="/products" label="Back to Products" />
      <section className="text-navy-950">
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Shopping Cart</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">Cart</h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Review your items and proceed to checkout.
        </p>
      </section>

      <Card className="mx-auto mt-10 max-w-3xl p-6 sm:p-8">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-navy-900">
            <thead>
              <tr className="border-b border-line">
                <th className="py-3 pr-4 text-left font-semibold">Product</th>
                <th className="py-3 pr-4 text-left font-semibold">Price</th>
                <th className="py-3 pr-4 text-left font-semibold">Qty</th>
                <th className="py-3 pr-4 text-right font-semibold">Subtotal</th>
                <th className="py-3 text-right font-semibold">Remove</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId} className="border-b border-line transition-colors hover:bg-navy-50">
                  <td className="py-3 pr-4 font-medium">
                    <span className="flex items-center gap-3">
                      <img
                        src={item.image || FALLBACK_IMAGE}
                        alt={item.name}
                        loading="lazy"
                        className="h-14 w-14 shrink-0 rounded-lg border border-line object-cover"
                      />
                      <span>
                        {item.name}
                        {item.stockQty != null && item.quantity >= item.stockQty && (
                          <span className="block text-xs font-semibold text-orange-700">
                            Only {item.stockQty} available
                          </span>
                        )}
                      </span>
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-ink-muted">{formatPrice(item.priceRwf)}</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      >
                        −
                      </Button>
                      <span className="w-6 text-center font-semibold">{item.quantity}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Increase quantity of ${item.name}`}
                        disabled={item.stockQty != null && item.quantity >= item.stockQty}
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      >
                        +
                      </Button>
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-right font-medium">
                    {formatPrice(item.priceRwf * item.quantity)}
                  </td>
                  <td className="py-3 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-orange-600 hover:text-orange-500"
                      onClick={() => removeItem(item.productId)}
                      title="Remove"
                    >
                      ×
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 rounded-2xl border border-line bg-muted p-5 shadow-sm">
          <div className="flex justify-between text-sm text-ink-muted">
            <span>Items</span>
            <span>{cartCount}</span>
          </div>
          <div className="mt-1 flex justify-between text-base font-bold text-navy-950">
            <span>Total</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button as={Link} to="/checkout" variant="accent" size="lg" disabled={cartTotal === 0}>
            Checkout — {formatPrice(cartTotal)}
          </Button>
          <Button as={Link} to="/products" variant="outline" size="lg">
            Continue shopping
          </Button>
          <Button type="button" variant="danger" size="lg" onClick={clearCart}>
            Clear Cart
          </Button>
        </div>
      </Card>
    </Container>
  );
}
