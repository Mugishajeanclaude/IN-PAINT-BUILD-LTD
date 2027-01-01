import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { Input } from "../Components/ui/Field";
import Container from "../Components/ui/Container";
import BackLink from "../Components/BackLink";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import { apiRequest } from "../services/api";
import { useCart } from "../context/CartContext";
import { useNotifications } from "../context/useNotifications";
import { productCategories } from "../constants/site";

const FALLBACK_IMAGE = "/enhanced/finished-home.jpg";

function formatPrice(value) {
  const amount = Number(value) || 0;
  return `${amount.toLocaleString()} RWF`;
}

export default function Shop() {
  const { addItem, cartCount, openCart } = useCart();
  const notify = useNotifications();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");


  // Debounce typing so each keystroke does not fire a slow API request.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (categoryFilter) params.append("category", categoryFilter);
    if (debouncedSearch) params.append("q", debouncedSearch);
    const query = params.toString() ? `?${params.toString()}` : "";

    apiRequest(`/products${query}`)
      .then((data) => {
        if (!active) return;
        setProducts(Array.isArray(data.products) ? data.products : []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load products. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryFilter, debouncedSearch]);

  function handleAddToCart(product) {
    addItem(product);
    notify.success(`${product.name} added to your cart.`, "Added to cart");
  }

  function clearFilters() {
    setSearch("");
    setCategoryFilter("");
  }

  return (
    <Container className="py-14 sm:py-20">
      <BackLink fallback="/" label="Back to Home" />
      <section className="text-navy-950">
        <p className="text-xs font-bold tracking-widest text-orange-600 uppercase">Products / Shop</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">
          Paints, tools and building materials
        </h1>
        <p className="mt-4 max-w-2xl text-base text-ink-muted">
          Browse supplies for painting, construction and finishing. Prices are listed in
          Rwandan Francs (RWF).
        </p>
      </section>

      <div className="mt-10 flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full max-w-sm">
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products…"
              aria-label="Search products"
            />
          </div>
          <p className="text-sm text-ink-muted">
            {products.length} {products.length === 1 ? "product" : "products"}
            {cartCount > 0 && (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={openCart}
                  className="font-semibold text-orange-600 hover:text-orange-500"
                >
                  Cart ({cartCount})
                </button>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={categoryFilter === "" ? "accent" : "outline"}
            size="sm"
            onClick={() => setCategoryFilter("")}
          >
            All Categories
          </Button>
          {productCategories.map((cat) => (
            <Button
              key={cat}
              type="button"
              variant={categoryFilter === cat ? "accent" : "outline"}
              size="sm"
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingState message="Loading products…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products found"
            description="No products match your search or category. Try a different search or clear the filters."
            action={
              <Button type="button" variant="accent" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const image = product.images?.[0] || FALLBACK_IMAGE;
              const hasDiscount =
                product.compareAtPriceRwf && Number(product.compareAtPriceRwf) > Number(product.priceRwf);
              const isOutOfStock = !product.inStock || !(Number(product.stockQty) > 0);
              return (
                <Card key={product._id} className="group h-full overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
                  <div className="relative mb-4 overflow-hidden rounded-xl">
                    <img
                      src={image}
                      alt={product.name}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {product.featured && (
                      <span className="absolute top-3 left-3">
                        <Badge tone="orange">Featured</Badge>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="navy">{product.category}</Badge>
                    {isOutOfStock ? (
                      <span className="text-xs font-semibold text-orange-700">Out of stock</span>
                    ) : (
                      <span className="text-xs font-medium text-ink-muted">
                        {product.stockQty} available
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-navy-950">
                    <Link to={`/products/${product.slug}`} className="line-clamp-2 hover:text-orange-600">
                      {product.name}
                    </Link>
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                    {product.shortDescription || ""}
                  </p>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-xl font-extrabold tracking-tight text-navy-950">
                      {formatPrice(product.priceRwf)}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm text-ink-muted line-through">
                        {formatPrice(product.compareAtPriceRwf)}
                      </span>
                    )}
                    {product.unit && <span className="text-xs text-ink-muted">/ {product.unit}</span>}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button as={Link} to={`/products/${product.slug}`} variant="outline" size="sm" className="flex-1">
                      View details
                    </Button>
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      className="flex-1"
                      disabled={isOutOfStock}
                      onClick={() => handleAddToCart(product)}
                    >
                      {isOutOfStock ? "Out of stock" : "Add to cart"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Container>
  );
}
