import { useEffect, useState } from "react";
import Button from "../Components/ui/Button";
import Card from "../Components/ui/Card";
import { Badge } from "../Components/ui/Badge";
import { Select } from "../Components/ui/Field";
import { EmptyState, ErrorState, LoadingState } from "../Components/ui/States";
import DashboardShell from "../Components/DashboardShell";
import BackLink from "../Components/BackLink";
import { apiRequest } from "../services/api";
import { useNotifications } from "../context/useNotifications";
import { printInquiry } from "../utils/print";

function statusTone(status) {
  if (status === "new") return "orange";
  if (status === "read") return "navy";
  return "neutral";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

export default function AdminInquiryList() {
  const notify = useNotifications();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let active = true;
    const query = statusFilter ? `?status=${statusFilter}` : "";
    apiRequest(`/inquiries${query}`)
      .then((data) => {
        if (!active) return;
        setInquiries(data.inquiries || []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load enquiries. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function patchStatus(inquiry, status) {
    setBusyId(inquiry._id);
    setError("");
    try {
      const data = await apiRequest(`/inquiries/${inquiry._id}`, {
        method: "PATCH",
        body: { status },
      });
      setInquiries((prev) =>
        prev.map((item) => (item._id === inquiry._id ? data.inquiry : item))
      );
      notify.success(`Enquiry marked as ${status}.`, "Enquiry updated");
    } catch (err) {
      setError(err.message || "Could not update this enquiry. Please try again.");
      notify.error(err.message || "Could not update this enquiry. Please try again.", "Update failed");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(inquiry) {
    if (!window.confirm(`Delete enquiry from ${inquiry.name}?`)) return;
    setBusyId(inquiry._id);
    setError("");
    try {
      await apiRequest(`/inquiries/${inquiry._id}`, { method: "DELETE" });
      setInquiries((prev) => prev.filter((item) => item._id !== inquiry._id));
      notify.success(`Enquiry from ${inquiry.name} has been deleted.`, "Enquiry deleted");
    } catch (err) {
      setError(err.message || "Could not delete this enquiry. Please try again.");
      notify.error(err.message || "Could not delete this enquiry. Please try again.", "Delete failed");
    } finally {
      setBusyId("");
    }
  }

  function handlePrint(inquiry) {
    if (!printInquiry(inquiry)) {
      notify.error("Please allow popups to print this enquiry.", "Print blocked");
    }
  }

  return (
    <DashboardShell title="Enquiries" subtitle="Messages sent from the contact form.">
      <BackLink fallback="/admin" label="Back to Dashboard" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-48">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="closed">Closed</option>
          </Select>
        </div>
        <p className="text-sm text-ink-muted">
          {inquiries.length} {inquiries.length === 1 ? "enquiry" : "enquiries"}
        </p>
      </div>

      <Card className="mt-6 p-6 sm:p-8">
        {loading ? (
          <LoadingState message="Loading enquiries…" />
        ) : error ? (
          <ErrorState message={error} />
        ) : inquiries.length === 0 ? (
          <EmptyState
            title="No enquiries found"
            description="New enquiries from the contact form will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-navy-900">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="py-3 pr-4 font-semibold">From</th>
                  <th className="py-3 pr-4 font-semibold">Service</th>
                  <th className="py-3 pr-4 font-semibold">Message</th>
                  <th className="py-3 pr-4 font-semibold">Date</th>
                  <th className="py-3 pr-4 font-semibold">Status</th>
                  <th className="py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((inquiry) => (
                  <tr key={inquiry._id} className="border-b border-line transition-colors hover:bg-navy-50">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{inquiry.name}</div>
                      <div className="text-xs text-ink-muted">
                        <a href={`mailto:${inquiry.email}`} className="hover:text-orange-600">
                          {inquiry.email}
                        </a>
                        {inquiry.phone ? ` · ${inquiry.phone}` : ""}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-ink-muted">{inquiry.service}</td>
                    <td className="max-w-xs py-3 pr-4 text-ink-muted">
                      <span className="line-clamp-2">{inquiry.message}</span>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-ink-muted">{formatDate(inquiry.createdAt)}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={statusTone(inquiry.status)}>{inquiry.status}</Badge>
                      {inquiry.deletedByCustomer && (
                        <div className="mt-1 text-xs font-semibold text-orange-700">Deleted by customer</div>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {inquiry.status === "new" && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busyId === inquiry._id}
                            onClick={() => patchStatus(inquiry, "read")}
                          >
                            Mark read
                          </Button>
                        )}
                        {inquiry.status !== "closed" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyId === inquiry._id}
                            onClick={() => patchStatus(inquiry, "closed")}
                          >
                            Close
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === inquiry._id}
                          onClick={() => handlePrint(inquiry)}
                        >
                          Print
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={busyId === inquiry._id}
                          onClick={() => handleDelete(inquiry)}
                        >
                          Delete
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
