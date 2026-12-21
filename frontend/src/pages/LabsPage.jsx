import { useEffect, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_URL || "https://medicore-hms-production.up.railway.app";

export default function LabsPage() {
  const [tests, setTests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("hms_token");
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    Promise.all([
      fetch(`${API_BASE}/api/labs/tests`, { headers }).then(async (r) => {
        if (!r.ok) throw new Error(`Tests API ${r.status}`);
        return r.json();
      }),
      fetch(`${API_BASE}/api/labs/orders`, { headers }).then(async (r) => {
        if (!r.ok) throw new Error(`Orders API ${r.status}`);
        return r.json();
      }),
    ])
      .then(([tData, oData]) => {
        setTests(Array.isArray(tData) ? tData : []);
        setOrders(Array.isArray(oData) ? oData : []);
      })
      .catch((err) => setError(err.message || "Failed to load labs"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 p-6 text-slate-100">
      <div>
        <h1 className="text-2xl font-semibold">Lab &amp; Diagnostics</h1>
        <p className="text-sm text-slate-400">Available lab tests and recent orders</p>
      </div>

      {loading && <p className="text-slate-400">Loading lab data...</p>}
      {error && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          {error}
        </div>
      )}

      {!loading && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 font-medium">Lab Tests ({tests.length})</h2>
            <pre className="max-h-80 overflow-auto text-xs text-slate-300">
              {JSON.stringify(tests, null, 2)}
            </pre>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <h2 className="mb-3 font-medium">Lab Orders ({orders.length})</h2>
            <pre className="max-h-80 overflow-auto text-xs text-slate-300">
              {JSON.stringify(orders, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}