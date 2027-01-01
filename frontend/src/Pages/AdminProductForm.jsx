import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Field, Input, Select, Textarea } from "../Components/ui/Field";
import { ErrorState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { compressImage } from "../utils/image";
import { useNotifications } from "../context/useNotifications";

const initialForm = {
  name: "",
  slug: "",
  category: "",
  shortDescription: "",
  description: "",
  priceRwf: "",
  compareAtPriceRwf: "",
  sku: "",
  barcode: "",
  tags: "",
  inStock: true,
  stockQty: 0,
  unit: "piece",
  images: [],
  metaTitle: "",
  metaDescription: "",
  featured: false,
  status: "active",
};

function parseList(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function validate(form) {
  const next = {};
  if (!form.name?.trim()) next.name = "Name is required";
  if (!form.slug?.trim()) next.slug = "Slug is required";
  if (!form.category?.trim()) next.category = "Category is required";
  const price = Number(form.priceRwf);
  if (form.priceRwf === "" || !Number.isFinite(price) || price < 0) {
    next.priceRwf = "Price in RWF must be a number greater than or equal to 0";
  }
  return next;
}

function buildPayload(form) {
  return {
    name: form.name.trim(),
    slug: form.slug.trim().toLowerCase(),
    category: form.category.trim(),
    shortDescription: form.shortDescription.trim(),
    description: form.description.trim(),
    priceRwf: Number(form.priceRwf),
    compareAtPriceRwf: form.compareAtPriceRwf === "" ? undefined : Number(form.compareAtPriceRwf),
    sku: form.sku.trim(),
    barcode: form.barcode.trim(),
    tags: parseList(form.tags),
    inStock: form.inStock,
    stockQty: Number(form.stockQty) || 0,
    unit: form.unit,
    images: Array.isArray(form.images) ? form.images.filter(Boolean) : [],
    metaTitle: form.metaTitle.trim() || form.name.trim(),
    metaDescription: form.metaDescription.trim(),
    featured: form.featured,
    status: form.status,
  };
}

function formFromProduct(product) {
  return {
    name: product.name || "",
    slug: product.slug || "",
    category: product.category || "",
    shortDescription: product.shortDescription || "",
    description: product.description || "",
    priceRwf: String(product.priceRwf ?? ""),
    compareAtPriceRwf: product.compareAtPriceRwf ? String(product.compareAtPriceRwf) : "",
    sku: product.sku || "",
    barcode: product.barcode || "",
    tags: (product.tags || []).join(", "),
    inStock: product.inStock !== false,
    stockQty: product.stockQty || 0,
    unit: product.unit || "piece",
    images: Array.isArray(product.images) ? product.images.filter(Boolean) : [],
    metaTitle: product.metaTitle || "",
    metaDescription: product.metaDescription || "",
    featured: Boolean(product.featured),
    status: product.status || "active",
  };
}

export default function AdminProductForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotifications();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) return undefined;
    apiRequest("/products?status=all")
      .then((data) => {
        if (!active) return;
        const found = (data.products || []).find((p) => String(p._id) === String(id));
        if (found) setForm(formFromProduct(found));
      })
      .catch(() => {
        // Ignore load failures; the form stays empty and submission will surface errors.
      });
    return () => {
      active = false;
    };
  }, [id]);

  const update = (field) => (event) => {
    if (event.target.type === "checkbox") {
      setForm((prev) => ({ ...prev, [field]: event.target.checked }));
    } else if (event.target.type === "number") {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
    } else {
      setForm((prev) => ({ ...prev, [field]: event.target.value }));
    }
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setUploading(true);
    setErrors((prev) => ({ ...prev, images: "" }));
    try {
      const uploaded = [];
      for (const file of files) {
        const processed = await compressImage(file);
        const body = new FormData();
        body.append("image", processed);
        const data = await apiRequest("/uploads", { method: "POST", body });
        if (data?.url) uploaded.push(data.url);
      }
      if (uploaded.length) {
        setForm((prev) => ({ ...prev, images: [...prev.images, ...uploaded] }));
        notify.success(
          uploaded.length === 1 ? "Image uploaded." : `${uploaded.length} images uploaded.`,
          "Upload complete"
        );
      }
    } catch (err) {
      setErrors((prev) => ({ ...prev, images: err.message || "Failed to upload image." }));
      notify.error(err.message || "Failed to upload image.", "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeImage(index) {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const next = validate(form);
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    setSubmitting(true);
    setErrors({});
    try {
      const payload = buildPayload(form);
      if (id) {
        await apiRequest(`/products/${id}`, { method: "PATCH", body: payload });
        notify.success(`"${payload.name}" has been updated.`, "Product updated");
      } else {
        await apiRequest("/products", { method: "POST", body: payload });
        notify.success(`"${payload.name}" has been created.`, "Product created");
      }
      navigate("/admin/products", { replace: true });
    } catch (err) {
      const fieldErrors = {};
      if (Array.isArray(err.details)) {
        for (const detail of err.details) {
          if (detail?.field) fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors({
        ...fieldErrors,
        general: err.message || "Failed to save product. Please try again.",
      });
      notify.error(err.message || "Failed to save product. Please try again.", "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardShell
      title={id ? "Edit Product" : "Add Product"}
      subtitle={id ? "Update product details." : "Create a new product."}
    >
      <BackLink fallback="/admin/products" label="Back to Products" />
      <Card className="mx-auto max-w-3xl p-6 sm:p-8">
        {errors.general && (
          <div className="mb-5">
            <ErrorState message={errors.general} />
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Name *" htmlFor="product-name" error={errors.name}>
              <Input id="product-name" value={form.name} onChange={update("name")} placeholder="e.g. Premium Interior Wall Paint 20L" />
            </Field>
            <Field label="Slug *" htmlFor="product-slug" error={errors.slug}>
              <Input id="product-slug" value={form.slug} onChange={update("slug")} placeholder="e.g. premium-interior-wall-paint-20l" />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Category *" htmlFor="product-category" error={errors.category}>
              <Input id="product-category" value={form.category} onChange={update("category")} placeholder="e.g. Paints and coatings" />
            </Field>
            <Field label="Unit" htmlFor="product-unit">
              <Select id="product-unit" value={form.unit} onChange={update("unit")}>
                <option value="piece">Piece</option>
                <option value="liter">Liter</option>
                <option value="kg">Kg</option>
                <option value="roll">Roll</option>
                <option value="set">Set</option>
                <option value="box">Box</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Short description" htmlFor="product-shortDescription">
              <Input id="product-shortDescription" value={form.shortDescription} onChange={update("shortDescription")} placeholder="One-line summary shown in lists" />
            </Field>
            <Field label="Description" htmlFor="product-description">
              <Textarea id="product-description" rows={3} value={form.description} onChange={update("description")} placeholder="Full product description" />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Price (RWF) *" htmlFor="product-priceRwf" error={errors.priceRwf}>
              <Input id="product-priceRwf" type="number" min="0" value={form.priceRwf} onChange={update("priceRwf")} placeholder="0" />
            </Field>
            <Field label="Compare-at price (RWF)" htmlFor="product-compareAtPriceRwf">
              <Input id="product-compareAtPriceRwf" type="number" min="0" value={form.compareAtPriceRwf} onChange={update("compareAtPriceRwf")} placeholder="0" />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="SKU" htmlFor="product-sku">
              <Input id="product-sku" value={form.sku} onChange={update("sku")} placeholder="Optional" />
            </Field>
            <Field label="Barcode" htmlFor="product-barcode">
              <Input id="product-barcode" value={form.barcode} onChange={update("barcode")} placeholder="Optional" />
            </Field>
          </div>

          <Field label="Tags (comma-separated)" htmlFor="product-tags" hint="e.g. paint, brush, tools">
            <Input id="product-tags" value={form.tags} onChange={update("tags")} placeholder="paint, brush, tools" />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Stock quantity" htmlFor="product-stockQty">
              <Input id="product-stockQty" type="number" min="0" value={form.stockQty} onChange={update("stockQty")} />
            </Field>
            <Field label="Status" htmlFor="product-status">
              <Select id="product-status" value={form.status} onChange={update("status")}>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </Select>
            </Field>
          </div>

          <Field
            label="Product images"
            htmlFor="product-images"
            hint="Upload one or more images (JPG, PNG, WEBP, GIF). Max 5MB each."
            error={errors.images}
          >
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                id="product-images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                disabled={uploading}
                className="block w-full text-sm text-ink-muted file:mr-4 file:rounded-lg file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-navy-800 disabled:opacity-60"
              />
              {uploading && <p className="text-sm text-ink-muted">Uploading image...</p>}
              {form.images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {form.images.map((url, index) => (
                    <div key={`${url}-${index}`} className="group relative overflow-hidden rounded-xl border border-line bg-muted">
                      <img
                        src={url}
                        alt={`Product image ${index + 1}`}
                        className="h-32 w-full object-cover"
                        loading="lazy"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 rounded-md bg-white/95 px-2 py-1 text-xs font-semibold text-red-700 shadow-sm ring-1 ring-red-200 hover:bg-red-50"
                        aria-label={`Remove image ${index + 1}`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Meta title" htmlFor="product-metaTitle">
              <Input id="product-metaTitle" value={form.metaTitle} onChange={update("metaTitle")} placeholder="Defaults to product name" />
            </Field>
            <Field label="Meta description" htmlFor="product-metaDescription">
              <Input id="product-metaDescription" value={form.metaDescription} onChange={update("metaDescription")} placeholder="Optional" />
            </Field>
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
              <input type="checkbox" checked={form.featured} onChange={update("featured")} className="h-4 w-4 rounded accent-orange-500" />
              Featured
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-navy-900">
              <input type="checkbox" checked={form.inStock} onChange={update("inStock")} className="h-4 w-4 rounded accent-orange-500" />
              In stock
            </label>
          </div>

          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={submitting || uploading}>
            {submitting ? "Saving..." : uploading ? "Uploading image..." : id ? "Save changes" : "Create Product"}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}
