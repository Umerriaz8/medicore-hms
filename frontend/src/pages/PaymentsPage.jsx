import { useEffect, useState } from "react";
import { Plus, Trash2, Search, X } from "lucide-react";
import api from "../api/client";

const emptyForm = {
  invoice_id: "",
  payment_reference: "",
  amount: "",
  payment_method: "CASH",
  payment_status: "COMPLETED",
  notes: "",
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [payRes, invRes] = await Promise.all([api.get("/payments"), api.get("/invoices")]);
      setPayments(Array.isArray(payRes.data?.data) ? payRes.data.data : []);
      setInvoices(Array.isArray(invRes.data?.data) ? invRes.data.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const invoiceMap = Object.fromEntries(
    invoices.map((inv) => [inv.invoice_id ?? inv.id, inv.invoice_number || `#${inv.invoice_id ?? inv.id}`])
  );

  const makeRef = () => `PAY-${Date.now().toString().slice(-8)}`;

  const openCreate = () => {
    setForm({
      ...emptyForm,
      invoice_id: invoices[0]?.invoice_id ?? invoices[0]?.id ?? "",
      payment_reference: makeRef(),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.post("/payments", {
        invoice_id: Number(form.invoice_id),
        payment_reference: form.payment_reference.trim() || makeRef(),
        amount: Number(form.amount),
        payment_method: form.payment_method,
        payment_status: form.payment_status,
        notes: form.notes.trim() || null,
      });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to record payment");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this payment record?")) return;
    setError("");
    try { await api.delete(`/payments/${id}`); await loadData(); }
    catch (err) { setError(err.response?.data?.message || "Failed to delete payment"); }
  };

  const filtered = payments.filter((pay) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const invLabel = invoiceMap[pay.invoice_id] || "";
    const method = pay.payment_method || pay.method || "";
    const ref = pay.payment_reference || pay.reference_number || "";
    const status = pay.payment_status || "";
    return `${invLabel} ${method} ${ref} ${status}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Payments</h2>
          <p className="text-sm text-slate-400">Record and review invoice settlements</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition cursor-pointer">
          <Plus className="w-4 h-4" /> Record Payment
        </button>
      </div>
      {error && <div className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-sm">{error}</div>}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice, method, reference..." className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500" />
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="py-3 px-4">ID</th><th className="py-3 px-4">Invoice</th><th className="py-3 px-4">Reference</th>
              <th className="py-3 px-4">Amount</th><th className="py-3 px-4">Method</th><th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr><td colSpan="7" className="py-8 text-center text-slate-400">Loading payments...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="7" className="py-8 text-center text-slate-400">No payments recorded.</td></tr>
            ) : filtered.map((pay, idx) => {
              const id = pay.payment_id ?? pay.id ?? idx;
              return (
                <tr key={id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 text-slate-400">#{id}</td>
                  <td className="py-3 px-4 font-medium text-white">{invoiceMap[pay.invoice_id] || `#${pay.invoice_id}`}</td>
                  <td className="py-3 px-4 text-slate-300">{pay.payment_reference || pay.reference_number || "-"}</td>
                  <td className="py-3 px-4 font-semibold text-teal-300">{Number(pay.amount || 0).toFixed(2)}</td>
                  <td className="py-3 px-4 text-slate-300">{pay.payment_method || pay.method || "-"}</td>
                  <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-200">{pay.payment_status || "COMPLETED"}</span></td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => handleDelete(id)} className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Record Payment</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Invoice</label>
                <select required value={form.invoice_id} onChange={(e) => setForm({ ...form, invoice_id: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="">Select invoice</option>
                  {invoices.map((inv) => { const invId = inv.invoice_id ?? inv.id; return <option key={invId} value={invId}>{inv.invoice_number || `#${invId}`} ({Number(inv.total_amount || 0).toFixed(2)})</option>; })}
                </select>
              </div>
              <div><label className="block text-xs text-slate-300 mb-1">Payment Reference</label><input required value={form.payment_reference} onChange={(e) => setForm({ ...form, payment_reference: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div><label className="block text-xs text-slate-300 mb-1">Amount</label><input type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Method</label>
                <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="CASH">CASH</option><option value="CARD">CARD</option><option value="BANK_TRANSFER">BANK_TRANSFER</option><option value="MOBILE_WALLET">MOBILE_WALLET</option><option value="INSURANCE_SETTLEMENT">INSURANCE_SETTLEMENT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Status</label>
                <select value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="COMPLETED">COMPLETED</option><option value="PENDING">PENDING</option><option value="FAILED">FAILED</option><option value="REFUNDED">REFUNDED</option>
                </select>
              </div>
              <div><label className="block text-xs text-slate-300 mb-1">Notes (optional)</label><input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-sm text-slate-200 cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm cursor-pointer disabled:opacity-50">{saving ? "Saving..." : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}