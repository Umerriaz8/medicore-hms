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

export default function LabsPage() {
  const [tests, setTests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    patient_name: "",
    doctor_name: "",
    test_name: "",
    priority: "Routine",
    notes: "",
  });

  async function loadLabs() {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("hms_token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    try {
      const [tRes, oRes] = await Promise.all([
        fetch(`${API_BASE}/api/labs/tests`, { headers }),
        fetch(`${API_BASE}/api/labs/orders`, { headers }),
      ]);

      const tParsed = await parseApiResponse(tRes);
      const oParsed = await parseApiResponse(oRes);

      if (!tRes.ok || !oRes.ok || !Array.isArray(tParsed.data) || !Array.isArray(oParsed.data)) {
        const badUrl = !tRes.ok || !Array.isArray(tParsed.data) ? "/api/labs/tests" : "/api/labs/orders";
        const badStatus = !tRes.ok ? tRes.status : oRes.status;
        setError(`Labs GET failed (${badStatus}) on ${API_BASE}${badUrl}`);
      }

      setTests(Array.isArray(tParsed.data) ? tParsed.data : []);
      setOrders(Array.isArray(oParsed.data) ? oParsed.data : []);
    } catch (e) {
      setError(e?.message || "Failed to load lab data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadLabs();
  }, []);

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
        setNotice(data?.message || `POST /api/labs/orders failed (${res.status}): ${rawText.slice(0, 120)}`);
        return;
      }
      if (!data) {
        setNotice(`Server returned non-JSON response (${res.status}). Check backend deploy/route.`);
        return;
      }
      setOrders((prev) => [data, ...prev]);
      setForm({ patient_name: "", doctor_name: "", test_name: "", priority: "Routine", notes: "" });
      setShowForm(false);
      setNotice("Lab order created.");
    } catch (err) {
      setError(err?.message || "Failed to create order");
    } finally {
      setSubmitting(false);
    }
  }

  const pendingCount = orders.filter((o) => (o.status || "Pending") === "Pending").length;
  const completedCount = orders.filter((o) => o.status === "Completed").length;

  return (
    <div className="space-y-6 p-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Lab &amp; Diagnostics</h1>
          <p className="text-sm text-slate-400">Test catalog, orders queue, and result tracking</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadLabs}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
          >
            Refresh
          </button>
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500"
          >
            {showForm ? "Close Form" : "+ New Lab Order"}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Catalog Tests</div>
          <div className="mt-1 text-2xl font-semibold">{tests.length}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Pending Orders</div>
          <div className="mt-1 text-2xl font-semibold text-amber-300">{pendingCount}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="text-xs text-slate-400">Completed</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-300">{completedCount}</div>
        </div>
      </div>

      {notice && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreateOrder}
          className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 sm:grid-cols-2"
        >
          <input
            required
            placeholder="Patient Name"
            value={form.patient_name}
            onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            placeholder="Doctor Name"
            value={form.doctor_name}
            onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Test Name (e.g. CBC, Lipid Panel)"
            value={form.test_name}
            onChange={(e) => setForm({ ...form, test_name: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          />
          <select
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
          >
            <option value="Routine">Routine</option>
            <option value="Urgent">Urgent</option>
            <option value="STAT">STAT</option>
          </select>
          <input
            placeholder="Notes / Sample instructions"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <button
              disabled={submitting}
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-500 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Lab Order"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          placeholder="Search patient, test, doctor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Test</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  Loading orders...
                </td>
              </tr>
            ) : filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                  No lab orders yet. Create one above or import lab_orders table in DB.
                </td>
              </tr>
            ) : (
              filteredOrders.map((o, idx) => (
                <tr key={o.id ?? idx} className="border-b border-slate-800/60">
                  <td className="px-4 py-3">{o.patient_name || "-"}</td>
                  <td className="px-4 py-3">{o.test_name || "-"}</td>
                  <td className="px-4 py-3">{o.doctor_name || "-"}</td>
                  <td className="px-4 py-3">{o.priority || "Routine"}</td>
                  <td className="px-4 py-3">{o.status || "Pending"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}