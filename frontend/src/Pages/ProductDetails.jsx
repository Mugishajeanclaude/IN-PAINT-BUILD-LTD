import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { ErrorState, LoadingState } from "../Components/ui/States";
import { apiRequest } from "../services/api";
import { useCart } from "../context/CartContext";
import { useNotifications } from "../context/useNotifications";

const FALLBACK_IMAGE = "/enhanced/finished-home.jpg";

function formatPrice(value) {
  const amount = Number(value) || 0;
  return `${amount.toLocaleString()} RWF`;
}

export default function ProductDetails() {
  // The shop links here by slug: /products/:slug (param is named "id" in App.jsx)
  const { id: slug } = useParams();
  const { addItem, cartCount, openCart } = useCart();
  const notify = useNotifications();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest(`/products/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (!active) return;
        setProduct(data.product || null);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.status === 404
            ? "This product could not be found. It may have been removed from the shop."
            : err.message || "Could not load this product. Please try again."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <Container className="py-14 sm:py-20">
        <LoadingState message="Loading product…" />
      </Container>
    );
  }

  if (error || !product) {
    return (
      <Container className="py-14 sm:py-20">
        <ErrorState message={error || "This product could not be found."} />
        <div className="mt-6">
          <Button as={Link} to="/products" variant="outline">
            Back to Products
          </Button>
        </div>
      </Container>
    );
  }

  const image = product.images?.[0] || FALLBACK_IMAGE;
  const hasDiscount =
    product.compareAtPriceRwf && Number(product.compareAtPriceRwf) > Number(product.priceRwf);
  const isOutOfStock = !product.inStock || !(Number(product.stockQty) > 0);

  function handleAddToCart() {
    addItem(product);
    setAdded(true);
    notify.success(`${product.name} added to your cart.`, "Added to cart");
  }

  return (
    <Container className="py-14 sm:py-20">
      <BackLink fallback="/products" label="Back to Products" />

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl border border-line shadow-card">
          <img src={image} alt={product.name} className="aspect-[4/3] h-full w-full object-cover" />
          {product.featured && (
            <span className="absolute top-4 left-4">
              <Badge tone="orange">Featured</Badge>
            </span>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="navy">{product.category}</Badge>
            {isOutOfStock ? (
              <Badge tone="neutral">Out of stock</Badge>
            ) : (
              <Badge tone="navy">{product.stockQty} available</Badge>
            )}
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-950">{product.name}</h1>
          {product.shortDescription && (
            <p className="mt-3 text-base leading-relaxed text-ink-muted">{product.shortDescription}</p>
          )}

          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold tracking-tight text-navy-950">
              {formatPrice(product.priceRwf)}
            </span>
            {hasDiscount && (
              <span className="text-lg text-ink-muted line-through">{formatPrice(product.compareAtPriceRwf)}</span>
            )}
            {product.unit && <span className="text-sm text-ink-muted">per {product.unit}</span>}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              type="button"
              variant="accent"
              size="lg"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
            >
              {isOutOfStock ? "Out of stock" : added ? "Added to cart ✓" : "Add to cart"}
            </Button>
            {cartCount > 0 && (
              <Button type="button" variant="outline" size="lg" onClick={openCart}>
                View cart ({cartCount})
              </Button>
            )}
          </div>

          {product.description && (
            <Card className="mt-8 p-6">
              <h2 className="text-sm font-bold tracking-wider text-navy-900 uppercase">Description</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
                {product.description}
              </p>
            </Card>
          )}

          <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
            {product.sku && (
              <div>
                <dt className="font-semibold text-navy-900">SKU</dt>
                <dd className="mt-0.5 text-ink-muted">{product.sku}</dd>
              </div>
            )}
            {product.unit && (
              <div>
                <dt className="font-semibold text-navy-900">Unit</dt>
                <dd className="mt-0.5 text-ink-muted">{product.unit}</dd>
              </div>
            )}
          </dl>

          {product.tags?.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <Badge key={tag} tone="neutral">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </Container>
  );
}
