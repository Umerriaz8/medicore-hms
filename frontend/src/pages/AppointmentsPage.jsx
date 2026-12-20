import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Search, X } from "lucide-react";
import api from "../api/client";

const normalizeDatetime = (v) => {
  if (!v) return toLocalDatetime();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v + "T09:00";
  return v;
};
const toLocalDatetime = (d = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const emptyForm = {
  patient_id: "",
  doctor_id: "",
  department_id: "",
  appointment_date: toLocalDatetime(),
  status: "BOOKED",
  reason: "",
};

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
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
      const [apptRes, patRes, docRes, deptRes] = await Promise.all([
        api.get("/appointments"),
        api.get("/patients"),
        api.get("/doctors"),
        api.get("/departments"),
      ]);
      setAppointments(Array.isArray(apptRes.data?.data) ? apptRes.data.data : []);
      setPatients(Array.isArray(patRes.data?.data) ? patRes.data.data : []);
      setDoctors(Array.isArray(docRes.data?.data) ? docRes.data.data : []);
      setDepartments(Array.isArray(deptRes.data?.data) ? deptRes.data.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load appointments");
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
    doctors.map((d) => [d.doctor_id ?? d.id, `${d.first_name} ${d.last_name}`])
  );
  const deptMap = Object.fromEntries(
    departments.map((d) => [d.department_id, d.name])
  );

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      patient_id: patients[0]?.patient_id ?? patients[0]?.id ?? "",
      doctor_id: doctors[0]?.doctor_id ?? doctors[0]?.id ?? "",
      department_id: departments[0]?.department_id ?? "",
    });
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setEditingId(a.appointment_id ?? a.id);
    setForm({
      patient_id: a.patient_id ?? "",
      doctor_id: a.doctor_id ?? "",
      department_id: a.department_id ?? "",
      appointment_date: a.appointment_date ? String(a.appointment_date).slice(0, 16) : "",
      status: a.status || "SCHEDULED",
      reason: a.reason || "",
    });
    setModalOpen(true);
  };

  
const buildAppointmentPayload = (form) => {
  const rawDt = String(form.appointment_date || "").trim();
  const [datePart, timePartRaw] = rawDt.includes("T") ? rawDt.split("T") : [rawDt, form.start_time || ""];
  const cleanTime = timePartRaw ? (timePartRaw.length === 5 ? timePartRaw + ":00" : timePartRaw.slice(0, 8)) : "";
  return {
    ...form,
    patient_id: form.patient_id ? Number(form.patient_id) : "",
    doctor_id: form.doctor_id ? Number(form.doctor_id) : "",
    department_id: form.department_id ? Number(form.department_id) : "",
    appointment_date: datePart,
    start_time: form.start_time || cleanTime,
  };
};

const normalizeApptStatus = (v) => {
  const up = String(v || "BOOKED").trim().toUpperCase();
  if (up === "SCHEDULED") return "BOOKED";
  const allowed = ["BOOKED", "CHECKED_IN", "IN_CONSULTATION", "COMPLETED", "CANCELLED", "NO_SHOW"];
  return allowed.includes(up) ? up : "BOOKED";
};
const toApptPayload = (f) => {
  const raw = String(f.appointment_date || "").trim();
  const [d, t] = raw.includes("T") ? raw.split("T") : [raw, f.start_time || ""];
  const doc = (typeof doctors !== "undefined" ? doctors : []).find(
    (x) => String(x.doctor_id ?? x.id) === String(f.doctor_id)
  );
  const deptId = f.department_id || (doc && doc.department_id) || "";
  const timeVal = f.start_time || (t ? (t.length === 5 ? t + ":00" : t.slice(0, 8)) : "");
  return {
    ...f,
    status: normalizeApptStatus(f.status),
    patient_id: f.patient_id ? Number(f.patient_id) : "",
    doctor_id: f.doctor_id ? Number(f.doctor_id) : "",
    department_id: deptId ? Number(deptId) : "",
    appointment_date: d,
    start_time: timeVal,
  };
};
const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = toApptPayload(form);
      if (editingId) {
        await api.put(`/appointments/${editingId}`, payload);
      } else {
        await api.post("/appointments", payload);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save appointment");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this appointment?")) return;
    setError("");
    try {
      await api.delete(`/appointments/${id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete appointment");
    }
  };

  const filtered = appointments.filter((a) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const patName = a.patient_name || patientMap[a.patient_id] || "";
    const docName = a.doctor_name || doctorMap[a.doctor_id] || "";
    const hay = `${patName} ${docName} ${a.status || ""} ${a.reason || ""}`.toLowerCase();
    return hay.includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-white">Appointments</h2>
          <p className="text-sm text-slate-400">Schedule and track patient visits</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Appointment
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patient, doctor, status..."
          className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
        />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Patient</th>
              <th className="py-3 px-4">Doctor</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading ? (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-400">Loading appointments...</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-400">No appointments found.</td>
              </tr>
            ) : (
              filtered.map((a) => {
                const id = a.appointment_id ?? a.id;
                return (
                  <tr key={id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-slate-400">#{id}</td>
                    <td className="py-3 px-4 font-medium text-white">
                      {a.patient_name || patientMap[a.patient_id] || `#${a.patient_id}`}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {a.doctor_name || doctorMap[a.doctor_id] || `#${a.doctor_id}`}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {a.appointment_date ? String(a.appointment_date).replace("T", " ").slice(0, 16) : "-"}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs bg-teal-500/15 text-teal-300">
                        {a.status || "SCHEDULED"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-300">{a.reason || "-"}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEdit(a)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(id)}
                        className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">
                {editingId ? "Edit Appointment" : "New Appointment"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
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
                  required
                  value={form.doctor_id}
                  onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">Select doctor</option>
                  {doctors.map((d) => {
                    const did = d.doctor_id ?? d.id;
                    return (
                      <option key={did} value={did}>
                        {d.first_name} {d.last_name}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Department</label>
                <select
                  value={form.department_id}
                  onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="">Optional</option>
                  {departments.map((dept) => (
                    <option key={dept.department_id} value={dept.department_id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                >
                  <option value="BOOKED">BOOKED</option>
                  <option value="CHECKED_IN">CHECKED_IN</option>
                  <option value="IN_CONSULTATION">IN_CONSULTATION</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="NO_SHOW">NO_SHOW</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Appointment Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={form.appointment_date}
                  onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-300 mb-1">Reason</label>
                <input
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-sm text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm cursor-pointer disabled:opacity-50"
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
