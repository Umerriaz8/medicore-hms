import { useState } from "react";
import api from "../api/client";

export default function AdmissionModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    patient_id: "",
    doctor_id: "",
    bed_id: "",
    admission_reason: "",
    notes: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const payload = {
        patient_id: Number(form.patient_id),
        doctor_id: Number(form.doctor_id),
        bed_id: Number(form.bed_id),
        admission_reason: form.admission_reason.trim() || null,
        notes: form.notes.trim() || null
      };
      const res = await api.post("/admissions", payload);
      onCreated?.(res?.data?.data ?? res?.data);
      setForm({ patient_id: "", doctor_id: "", bed_id: "", admission_reason: "", notes: "" });
      onClose?.();
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Failed to create admission");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Create Admission</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">✕</button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <input name="patient_id" type="number" min="1" required placeholder="Patient ID" value={form.patient_id} onChange={handleChange} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
            <input name="doctor_id" type="number" min="1" required placeholder="Doctor ID" value={form.doctor_id} onChange={handleChange} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
            <input name="bed_id" type="number" min="1" required placeholder="Bed ID" value={form.bed_id} onChange={handleChange} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          </div>
          <input name="admission_reason" placeholder="Admission reason" value={form.admission_reason} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <textarea name="notes" rows="2" placeholder="Notes (optional)" value={form.notes} onChange={handleChange} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300">Cancel</button>
            <button type="submit" disabled={submitting} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50">
              {submitting ? "Saving..." : "Admit Patient"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
