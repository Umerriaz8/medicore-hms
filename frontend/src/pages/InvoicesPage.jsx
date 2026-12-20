import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, X } from "lucide-react";
import api from "../api/client";

const emptyForm = {
  patient_id: "",
  encounter_id: "",
  admission_id: "",
  subtotal: "0",
  discount_amount: "0",
  tax_amount: "0",
  total_amount: "",
  status: "DRAFT",
};

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [invRes, patRes] = await Promise.all([api.get("/invoices"), api.get("/patients")]);
      setInvoices(Array.isArray(invRes.data?.data) ? invRes.data.data : []);
      setPatients(Array.isArray(patRes.data?.data) ? patRes.data.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const patientMap = Object.fromEntries(
    patients.map((p) => [p.patient_id ?? p.id, `${p.first_name} ${p.last_name}`])
  );

  const computeTotal = (sub, disc, tax) =>
    Math.max(0, (Number(sub) || 0) - (Number(disc) || 0) + (Number(tax) || 0)).toFixed(2);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, patient_id: patients[0]?.patient_id ?? patients[0]?.id ?? "", total_amount: "0.00" });
    setModalOpen(true);
  };

  const openEdit = (inv) => {
    setEditingId(inv.invoice_id ?? inv.id);
    setForm({
      patient_id: inv.patient_id ?? "",
      encounter_id: form.encounter_id ? Number(form.encounter_id) : null,
      admission_id: form.admission_id ? Number(form.admission_id) : null,
      subtotal: inv.subtotal ?? "0",
      discount_amount: inv.discount_amount ?? "0",
      tax_amount: inv.tax_amount ?? "0",
      total_amount: inv.total_amount ?? "",
      status: inv.status || "DRAFT",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const subtotal = Number(form.subtotal) || 0;
      const discount_amount = Number(form.discount_amount) || 0;
      const tax_amount = Number(form.tax_amount) || 0;
      const total_amount = form.total_amount !== "" ? Number(form.total_amount) : Math.max(0, subtotal - discount_amount + tax_amount);
      const payload = {
        patient_id: Number(form.patient_id),
        encounter_id: form.encounter_id ? Number(form.encounter_id) : null,
        admission_id: form.admission_id ? Number(form.admission_id) : null,
        subtotal, discount_amount, tax_amount, total_amount, status: form.status,
      };
      if (editingId) await api.put(`/invoices/${editingId}`, payload);
      else await api.post("/invoices", payload);
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save invoice");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this invoice?")) return;
    setError("");
    try { await api.delete(`/invoices/${id}`); await loadData(); }
    catch (err) { setError(err.response?.data?.message || "Failed to delete invoice"); }
  };

  const filtered = invoices.filter((inv) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const patName = inv.patient_name || patientMap[inv.patient_id] || "";
    return `${inv.invoice_number || ""} ${patName} ${inv.status || ""}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Invoices</h2>
          <p className="text-sm text-slate-400">Billing statements, discounts, tax, and status</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition cursor-pointer">
          <Plus className="w-4 h-4" /> New Invoice
        </button>
      </div>
      {error && <div className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-sm">{error}</div>}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice #, patient, status..." className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500" />
      </div>
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="py-3 px-4">Invoice #</th><th className="py-3 px-4">Patient</th><th className="py-3 px-4">Subtotal</th>
              <th className="py-3 px-4">Discount</th><th className="py-3 px-4">Tax</th><th className="py-3 px-4">Total</th>
              <th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr><td colSpan="8" className="py-8 text-center text-slate-400">Loading invoices...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan="8" className="py-8 text-center text-slate-400">No invoices found.</td></tr>
            ) : filtered.map((inv) => {
              const id = inv.invoice_id ?? inv.id;
              return (
                <tr key={id} className="hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-medium text-white">{inv.invoice_number || `#${id}`}</td>
                  <td className="py-3 px-4 text-slate-300">{inv.patient_name || patientMap[inv.patient_id] || `#${inv.patient_id}`}</td>
                  <td className="py-3 px-4 text-slate-300">{Number(inv.subtotal || 0).toFixed(2)}</td>
                  <td className="py-3 px-4 text-slate-300">{Number(inv.discount_amount || 0).toFixed(2)}</td>
                  <td className="py-3 px-4 text-slate-300">{Number(inv.tax_amount || 0).toFixed(2)}</td>
                  <td className="py-3 px-4 font-semibold text-teal-300">{Number(inv.total_amount || 0).toFixed(2)}</td>
                  <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-200">{inv.status || "DRAFT"}</span></td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button onClick={() => openEdit(inv)} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>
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
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">{editingId ? "Edit Invoice" : "New Invoice"}</h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Patient</label>
                <select required value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="">Select patient</option>
                  {patients.map((p) => { const pid = p.patient_id ?? p.id; return <option key={pid} value={pid}>{p.first_name} {p.last_name}</option>; })}
                </select>
              </div>
              <div><label className="block text-xs text-slate-300 mb-1">Encounter ID (optional)</label><input type="number" value={form.encounter_id} onChange={(e) => setForm({ ...form, encounter_id: form.encounter_id ? Number(form.encounter_id) : null})} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div><label className="block text-xs text-slate-300 mb-1">Admission ID (optional)</label><input type="number" value={form.admission_id} onChange={(e) => setForm({ ...form, admission_id: form.admission_id ? Number(form.admission_id) : null})} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div><label className="block text-xs text-slate-300 mb-1">Subtotal</label><input type="number" step="0.01" required value={form.subtotal} onChange={(e) => { const subtotal = e.target.value; setForm((prev) => ({ ...prev, subtotal, total_amount: computeTotal(subtotal, prev.discount_amount, prev.tax_amount) })); }} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div><label className="block text-xs text-slate-300 mb-1">Discount</label><input type="number" step="0.01" value={form.discount_amount} onChange={(e) => { const discount_amount = e.target.value; setForm((prev) => ({ ...prev, discount_amount, total_amount: computeTotal(prev.subtotal, discount_amount, prev.tax_amount) })); }} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div><label className="block text-xs text-slate-300 mb-1">Tax</label><input type="number" step="0.01" value={form.tax_amount} onChange={(e) => { const tax_amount = e.target.value; setForm((prev) => ({ ...prev, tax_amount, total_amount: computeTotal(prev.subtotal, prev.discount_amount, tax_amount) })); }} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div><label className="block text-xs text-slate-300 mb-1">Total Amount</label><input type="number" step="0.01" required value={form.total_amount} onChange={(e) => setForm({ ...form, total_amount: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" /></div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="DRAFT">DRAFT</option><option value="ISSUED">ISSUED</option><option value="PARTIALLY_PAID">PARTIALLY_PAID</option><option value="PAID">PAID</option><option value="VOID">VOID</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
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