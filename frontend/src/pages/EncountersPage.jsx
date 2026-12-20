import { useEffect, useState } from "react";
import api from "../api/client";

const emptyForm = {
  patient_id: "",
  doctor_id: "",
  department_id: "",
  encounter_type: "OPD",
  appointment_id: "",
  chief_complaint: "",
  diagnosis: "",
  notes: "",
};

export default function EncountersPage() {
  const [encounters, setEncounters] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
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
      const [encRes, patRes, docRes, depRes] = await Promise.all([
        api.get("/encounters"),
        api.get("/patients"),
        api.get("/doctors"),
        api.get("/departments"),
      ]);
      setEncounters(encRes.data?.data ?? encRes.data ?? []);
      setPatients(patRes.data?.data ?? patRes.data ?? []);
      setDoctors(docRes.data?.data ?? docRes.data ?? []);
      setDepartments(depRes.data?.data ?? depRes.data ?? []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load encounters");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const patientMap = Object.fromEntries(
    patients.map((p) => [p.patient_id ?? p.id, `${p.first_name} ${p.last_name}`])
  );
  const doctorMap = Object.fromEntries(
    doctors.map((d) => [d.doctor_id ?? d.id, d.full_name || `${d.first_name ?? ""} ${d.last_name ?? ""}`.trim() || `Doctor #${d.doctor_id ?? d.id}`])
  );
  const departmentMap = Object.fromEntries(
    departments.map((d) => [d.department_id ?? d.id, d.name || d.department_name || `Dept #${d.department_id ?? d.id}`])
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      patient_id: patients[0]?.patient_id ?? patients[0]?.id ?? "",
      doctor_id: doctors[0]?.doctor_id ?? doctors[0]?.id ?? "",
      department_id: departments[0]?.department_id ?? departments[0]?.id ?? "",
      encounter_type: "OPD",
    });
    setModalOpen(true);
  };

  const openEdit = (enc) => {
    setEditingId(enc.encounter_id ?? enc.id);
    setForm({
      patient_id: enc.patient_id ?? "",
      doctor_id: enc.doctor_id ?? "",
      department_id: enc.department_id ?? "",
      encounter_type: enc.encounter_type ?? "OPD",
      appointment_id: enc.appointment_id ?? "",
      chief_complaint: enc.chief_complaint ?? "",
      diagnosis: enc.diagnosis ?? "",
      notes: enc.notes ?? "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        patient_id: Number(form.patient_id),
        doctor_id: form.doctor_id ? Number(form.doctor_id) : null,
        department_id: Number(form.department_id),
        encounter_type: form.encounter_type,
        appointment_id: form.appointment_id ? Number(form.appointment_id) : null,
      };
      if (editingId) {
        await api.put(`/encounters/${editingId}`, payload);
      } else {
        await api.post("/encounters", payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save encounter");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await api.delete(`/encounters/${id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete encounter");
    }
  };

  const filtered = encounters.filter((enc) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const patName = enc.patient_name || patientMap[enc.patient_id] || "";
    const docName = enc.doctor_name || doctorMap[enc.doctor_id] || "";
    const depName = enc.department_name || departmentMap[enc.department_id] || "";
    const hay = `${patName} ${docName} ${depName} ${enc.encounter_type || ""} ${enc.chief_complaint || ""} ${enc.diagnosis || ""}`.toLowerCase();
    return hay.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white">Encounters</h1>
          <p className="text-sm text-slate-400">Clinical visit records and diagnoses</p>
        </div>
        <button
          onClick={openCreate}
          className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-medium px-4 py-2 rounded-lg text-sm"
        >
          + New Encounter
        </button>
      </div>

      {error && (
        <div className="bg-rose-950/60 border border-rose-800 text-rose-200 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search patient, doctor, diagnosis..."
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-white"
      />

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4">Doctor</th>
              <th className="py-3 px-4">Chief Complaint</th>
              <th className="py-3 px-4">Diagnosis</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">Loading...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400">No encounters found.</td>
              </tr>
            ) : (
              filtered.map((enc) => {
                const id = enc.encounter_id ?? enc.id;
                return (
                  <tr key={id}>
                    <td className="py-3 px-4 text-slate-400">#{id}</td>
                    <td className="py-3 px-4 font-medium text-white">
                      {enc.patient_name || patientMap[enc.patient_id] || `#${enc.patient_id}`}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {enc.doctor_name || doctorMap[enc.doctor_id] || "-"}
                    </td>
                    <td className="py-3 px-4 text-slate-300">{enc.chief_complaint || "-"}</td>
                    <td className="py-3 px-4 text-slate-300">{enc.diagnosis || "-"}</td>
                    <td className="py-3 px-4 space-x-2">
                      <button
                        onClick={() => openEdit(enc)}
                        className="text-teal-400 hover:underline text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(id)}
                        className="text-rose-400 hover:underline text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? "Edit Encounter" : "New Encounter"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Patient</label>
                <select
                  required
                  value={form.patient_id}
                  onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">Select patient</option>
                  {patients.map((p) => {
                    const pid = p.patient_id ?? p.id;
                    return (
                      <option key={pid} value={pid}>
                        {p.first_name} {p.last_name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Doctor</label>
                <select
                  value={form.doctor_id}
                  onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">Select doctor</option>
                  {doctors.map((d) => {
                    const did = d.doctor_id ?? d.id;
                    return (
                      <option key={did} value={did}>
                        {d.full_name || `${d.first_name ?? ""} ${d.last_name ?? ""}`.trim() || `Doctor #${did}`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Department</label>
                <select
                  required
                  value={form.department_id}
                  onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">Select department</option>
                  {departments.map((dep) => {
                    const depId = dep.department_id ?? dep.id;
                    return (
                      <option key={depId} value={depId}>
                        {dep.name || dep.department_name || `Department #${depId}`}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Encounter Type</label>
                <select
                  required
                  value={form.encounter_type}
                  onChange={(e) => setForm({ ...form, encounter_type: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="OPD">OPD</option>
                  <option value="IPD">IPD</option>
                  <option value="EMERGENCY">EMERGENCY</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Appointment ID (optional)</label>
                <input
                  type="number"
                  value={form.appointment_id}
                  onChange={(e) => setForm({ ...form, appointment_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Chief Complaint</label>
                <input
                  type="text"
                  value={form.chief_complaint}
                  onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Diagnosis</label>
                <input
                  type="text"
                  value={form.diagnosis}
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Notes</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm bg-slate-800 text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-sm bg-teal-500 text-slate-950 font-medium disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


