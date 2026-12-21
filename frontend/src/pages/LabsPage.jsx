import { useEffect, useMemo, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_URL || "https://medicore-hms-production.up.railway.app";

async function parseApiResponse(res) {
  const text = await res.text();
  try {
    return { data: JSON.parse(text), rawText: text };
  } catch {
    return { data: null, rawText: text };
  }
}

function PriorityBadge({ priority }) {
  const p = String(priority || "Routine").toUpperCase();
  const styles =
    p === "STAT"
      ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
      : p === "URGENT"
      ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
      : "border-slate-700 bg-slate-800/80 text-slate-300";
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles}`}>
      {priority || "Routine"}
    </span>
  );
}

function StatusBadge({ status }) {
  const isDone = String(status || "Pending") === "Completed";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isDone
          ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
          : "border-amber-500/35 bg-amber-500/15 text-amber-300"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isDone ? "bg-emerald-400" : "bg-amber-400"}`} />
      {status || "Pending"}
    </span>
  );
}

export default function LabsPage() {
  const handleDelete = async (order) => {
    const id = order?.id ?? order?.lab_order_id;
    if (!id || !window.confirm("Delete lab order #" + id + "?")) return;
    const token = localStorage.getItem("token");
    const base = (import.meta?.env?.VITE_API_URL || "/api").replace(/\/$/, "");
    const res = await fetch(base + "/labs/orders/" + id, {
      method: "DELETE",
      headers: token ? { Authorization: "Bearer " + token } : {},
    });
    if (res.ok) setOrders((prev) => prev.filter((o) => (o.id ?? o.lab_order_id) !== id));
  };

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    patient_name: "",
    doctor_name: "",
    test_name: "",
    priority: "Routine",
    notes: "",
  });

  const [editingOrder, setEditingOrder] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  async function loadLabs({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setError("");
    const token = localStorage.getItem("hms_token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 10000);
      const oRes = await fetch(`${API_BASE}/api/labs/orders`, {
        headers,
        signal: controller.signal,
      });
      clearTimeout(timer);

      const oParsed = await parseApiResponse(oRes);
      if (!oRes.ok || !Array.isArray(oParsed.data)) {
        if (!silent) {
          setError(`Could not sync lab orders (${oRes.status}).`);
          setOrders([]);
        }
        return;
      }
      setOrders(oParsed.data);
    } catch (e) {
      if (!silent) {
        setError(
          e?.name === "AbortError"
            ? "Request timed out Ã¢â‚¬â€ Railway may be waking up."
            : "Connection interrupted while syncing orders."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadLabs();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const status = (o.status || "Pending").toUpperCase();
      if (statusFilter !== "ALL" && status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        String(o.patient_name || "").toLowerCase().includes(q) ||
        String(o.test_name || "").toLowerCase().includes(q) ||
        String(o.doctor_name || "").toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  async function handleCreateOrder(e) {
    e.preventDefault();
    setSubmitting(true);
    setNotice("");
    setError("");
    const token = localStorage.getItem("hms_token");
    try {
      const res = await fetch(`${API_BASE}/api/labs/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });
      const { data, rawText } = await parseApiResponse(res);
      if (!res.ok) {
        setError(data?.message || `Order creation failed (${res.status}): ${rawText.slice(0, 100)}`);
        return;
      }
      if (!data) {
        setError(`Unexpected non-JSON response (${res.status}).`);
        return;
      }
      setOrders((prev) => [data, ...prev]);
      setForm({ patient_name: "", doctor_name: "", test_name: "", priority: "Routine", notes: "" });
      setShowForm(false);
      setNotice("New lab order queued.");
      loadLabs({ silent: true });
    } catch (err) {
      setError(err?.message || "Network error while saving order.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(order) {
    setEditingOrder({
      id: order.id,
      patient_name: order.patient_name || "",
      doctor_name: order.doctor_name || "",
      test_name: order.test_name || "",
      priority: order.priority || "Routine",
      status: order.status || "Pending",
      notes: order.notes || "",
    });
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingOrder?.id) return;
    setSavingEdit(true);
    setError("");
    const token = localStorage.getItem("hms_token");
    try {
      const res = await fetch(`${API_BASE}/api/labs/orders/${editingOrder.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(editingOrder),
      });
      const { data, rawText } = await parseApiResponse(res);
      if (!res.ok) {
        setError(data?.message || `Edit failed (${res.status}): ${rawText.slice(0, 100)}`);
        return;
      }
      setOrders((prev) =>
        prev.map((item) => (item.id === editingOrder.id ? { ...item, ...(data || editingOrder) } : item))
      );
      setNotice(`Order #${editingOrder.id} updated.`);
      setEditingOrder(null);
      loadLabs({ silent: true });
    } catch (err) {
      setError(err?.message || "Network error while updating order.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleMarkCompleted(order) {
    if (!order?.id) return;
    setUpdatingId(order.id);
    setError("");
    const token = localStorage.getItem("hms_token");
    try {
      const res = await fetch(`${API_BASE}/api/labs/orders/${order.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: "Completed" }),
      });
      const { data, rawText } = await parseApiResponse(res);
      if (!res.ok) {
        setError(data?.message || `Status update failed (${res.status}): ${rawText.slice(0, 100)}`);
        return;
      }
      setOrders((prev) =>
        prev.map((item) => (item.id === order.id ? { ...item, status: "Completed" } : item))
      );
      setNotice(`Order #${order.id} marked as Completed.`);
      loadLabs({ silent: true });
    } catch (err) {
      setError(err?.message || "Network error while updating status.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDeleteOrder(order) {
    if (!order?.id) return;
    if (!window.confirm(`Delete lab order for ${order.patient_name || "this patient"}?`)) return;
    setDeletingId(order.id);
    setError("");
    const token = localStorage.getItem("hms_token");
    try {
      const res = await fetch(`${API_BASE}/api/labs/orders/${order.id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const { data, rawText } = await parseApiResponse(res);
      if (!res.ok) {
        setError(data?.message || `Delete failed (${res.status}): ${rawText.slice(0, 100)}`);
        return;
      }
      setOrders((prev) => prev.filter((item) => item.id !== order.id));
      setNotice(`Order #${order.id} deleted.`);
      loadLabs({ silent: true });
    } catch (err) {
      setError(err?.message || "Network error while deleting order.");
    } finally {
      setDeletingId(null);
    }
  }

  const urgentCount = orders.filter((o) =>
    ["URGENT", "STAT"].includes(String(o.priority || "").toUpperCase())
  ).length;
  const pendingCount = orders.filter((o) => (o.status || "Pending") === "Pending").length;
  const completedCount = orders.filter((o) => o.status === "Completed").length;

  return (
    <div className="min-h-screen space-y-6 bg-[radial-gradient(ellipse_at_top,_rgba(20,184,166,0.09),_transparent_55%)] p-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/25 bg-teal-500/10 px-3 py-0.5 text-xs font-medium text-teal-300">
            Diagnostics &amp; Pathology
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            Lab &amp; Diagnostics
          </h1>
          <p className="text-sm text-slate-400">
            Orders queue, priority triage, and live completion tracking
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => loadLabs()}
            className="rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
          >
            Refresh
          </button>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:brightness-110"
          >
            {showForm ? "Close Form" : "+ New Lab Order"}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/65 p-5 backdrop-blur">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Urgent / STAT
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold tabular-nums text-rose-300">{urgentCount}</span>
            <span className="text-xs text-slate-500">Priority queue</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/65 p-5 backdrop-blur">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Pending Orders
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold tabular-nums text-amber-300">{pendingCount}</span>
            <span className="text-xs text-slate-500">Awaiting lab</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/90 bg-slate-900/65 p-5 backdrop-blur">
          <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Completed
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-semibold tabular-nums text-emerald-300">{completedCount}</span>
            <span className="text-xs text-slate-500">Verified</span>
          </div>
        </div>
      </div>

      {/* Feedback Banners */}
      {notice && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} className="text-xs text-emerald-300/80 hover:text-white">
            Dismiss
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <span>{error}</span>
          <button
            onClick={() => loadLabs()}
            className="rounded-lg border border-rose-400/30 px-2.5 py-1 text-xs hover:bg-rose-500/20"
          >
            Retry
          </button>
        </div>
      )}

      {/* New Order Form */}
      {showForm && (
        <form
          onSubmit={handleCreateOrder}
          className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/85 p-5 shadow-xl sm:grid-cols-2"
        >
          <input
            required
            placeholder="Patient Name"
            value={form.patient_name}
            onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
            className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-500"
          />
          <input
            placeholder="Doctor Name"
            value={form.doctor_name}
            onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
            className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-500"
          />
          <input
            required
            placeholder="Test Name (e.g. CBC, Lipid Panel)"
            value={form.test_name}
            onChange={(e) => setForm({ ...form, test_name: e.target.value })}
            className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-500"
          />
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-500"
          >
            <option value="Routine">Routine</option>
            <option value="Urgent">Urgent</option>
            <option value="STAT">STAT</option>
          </select>
          <input
            placeholder="Notes / Sample instructions"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-3.5 py-2.5 text-sm outline-none transition focus:border-teal-500 sm:col-span-2"
          />
          <div className="flex items-center gap-3 sm:col-span-2">
            <button
              disabled={submitting}
              type="submit"
              className="rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-400 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Lab Order"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEdit}
            className="grid w-full max-w-lg gap-4 rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <h2 className="text-lg font-semibold text-white">Edit Lab Order #{editingOrder.id}</h2>
              <p className="text-xs text-slate-400">Update patient, test, priority, or status</p>
            </div>
            <input
              required
              placeholder="Patient Name"
              value={editingOrder.patient_name}
              onChange={(e) => setEditingOrder({ ...editingOrder, patient_name: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
            />
            <input
              placeholder="Doctor Name"
              value={editingOrder.doctor_name}
              onChange={(e) => setEditingOrder({ ...editingOrder, doctor_name: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
            />
            <input
              required
              placeholder="Test Name"
              value={editingOrder.test_name}
              onChange={(e) => setEditingOrder({ ...editingOrder, test_name: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
            />
            <select
              value={editingOrder.priority}
              onChange={(e) => setEditingOrder({ ...editingOrder, priority: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-teal-500"
            >
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent</option>
              <option value="STAT">STAT</option>
            </select>
            <select
              value={editingOrder.status}
              onChange={(e) => setEditingOrder({ ...editingOrder, status: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-teal-500 sm:col-span-2"
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <input
              placeholder="Notes"
              value={editingOrder.notes}
              onChange={(e) => setEditingOrder({ ...editingOrder, notes: e.target.value })}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm outline-none focus:border-teal-500 sm:col-span-2"
            />
            <div className="flex items-center justify-end gap-2.5 sm:col-span-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                disabled={savingEdit}
                type="submit"
                className="rounded-xl bg-teal-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          placeholder="Search patient, test, doctor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2 text-sm outline-none transition focus:border-teal-500/70"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2 text-sm outline-none transition focus:border-teal-500/70"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-800/90 bg-slate-900/65 backdrop-blur">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800/90 bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-5 py-3.5">Patient</th>
              <th className="px-5 py-3.5">Test</th>
              <th className="px-5 py-3.5">Doctor</th>
              <th className="px-5 py-3.5">Priority</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                  Loading orders...
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                  No lab orders match this filter.
                </td>
              </tr>
            ) : (
              filteredOrders.map((o, idx) => {
                const isCompleted = (o.status || "Pending") === "Completed";
                return (
                  <tr key={o.id ?? idx} className="transition hover:bg-slate-800/35">
                    <td className="px-5 py-3.5 font-medium text-white">{o.patient_name || "-"}</td>
                    <td className="px-5 py-3.5 text-slate-200">{o.test_name || "-"}</td>
                    <td className="px-5 py-3.5 text-slate-300">{o.doctor_name || "-"}</td>
                    <td className="px-5 py-3.5">
                      <PriorityBadge priority={o.priority} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {!isCompleted && (
                          <button
                            disabled={updatingId === o.id}
                            onClick={() => handleMarkCompleted(o)}
                            className="rounded-lg bg-emerald-500/90 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                          >
                            {updatingId === o.id ? "..." : "Complete"}
                          </button>
                        )}
                        <button
                          onClick={() => startEdit(o)}
                          className="rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-700"
                        >
                          Edit
                        </button>
                      <button type="button" onClick={() => handleDelete(o)} className="ml-2 rounded-lg border border-rose-500/40 px-2.5 py-1 text-xs text-rose-300 hover:bg-rose-500/10">Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
