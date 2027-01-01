import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";

const STATUS_TONE = {
  draft: "neutral",
  active: "navy",
  archived: "neutral",
};

export default function AdminProductList() {
  const notify = useNotifications();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/products?status=all")
      .then((data) => {
        if (!active) return;
        setProducts(data.products || []);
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
  }, []);

  async function handleDelete(product) {
    if (!window.confirm(`Delete product "${product.name}"? This cannot be undone.`)) return;
    setDeletingId(product._id);
    setError("");
    try {
      await apiRequest(`/products/${product._id}`, { method: "DELETE" });
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      notify.success(`"${product.name}" has been deleted.`, "Product deleted");
    } catch (err) {
      setError(err.message || "Could not delete product. Please try again.");
      notify.error(err.message || "Could not delete product. Please try again.", "Delete failed");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <DashboardShell title="Products" subtitle="All products in the system, including drafts and archived ones.">
      <BackLink fallback="/admin" label="Back to Dashboard" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">
          {products.length} {products.length === 1 ? "product" : "products"} total
        </p>
        <Button as={Link} to="/admin/products/create" variant="accent" size="lg">
          + Add Product
        </Button>
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        {loading ? (
          <LoadingState message="Loading products…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No products yet"
            description="Create your first product and it will appear here."
            action={
              <Button as={Link} to="/admin/products/create" variant="accent">
                + Add Product
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-navy-900">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="py-3 pr-4 font-semibold">Name</th>
                  <th className="py-3 pr-4 font-semibold">Category</th>
                  <th className="py-3 pr-4 font-semibold">Price (RWF)</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 pr-4 font-semibold">Stock</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product._id} className="border-b border-line transition-colors hover:bg-navy-50">
                    <td className="py-3 pr-4 font-medium">
                      {product.name}
                      {product.slug ? <span className="mt-1 block text-xs text-ink-muted">{product.slug}</span> : null}
                    </td>
                    <td className="py-3 pr-4">{product.category}</td>
                    <td className="py-3 pr-4">{formatPrice(product.priceRwf)}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={STATUS_TONE[product.status] || "navy"}>{product.status}</Badge>
                    </td>
                    <td className="py-3 pr-4">{product.inStock ? (product.stockQty || 0) : "—"}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button as={Link} to={`/admin/products/edit/${product._id}`} variant="outline" size="sm">
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={deletingId === product._id}
                          onClick={() => handleDelete(product)}
                        >
                          {deletingId === product._id ? "Deleting…" : "Delete"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </DashboardShell>
  );
}

function formatPrice(value) {
  return `${(Number(value) || 0).toLocaleString()} RWF`;
}
