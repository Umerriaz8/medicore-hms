import { useMemo, useState } from "react";
export default function RecentAppointmentsTable({ appointments, patients, doctors, departments, globalSearch = "", onOpenQueue }) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const patientMap = useMemo(() => Object.fromEntries(patients.map((p) => [p.patient_id ?? p.id, p.full_name || p.name || `Patient #${p.patient_id ?? p.id}`])), [patients]);
  const doctorMap = useMemo(() => Object.fromEntries(doctors.map((d) => [d.doctor_id ?? d.id, d.full_name || d.name || `Doctor #${d.doctor_id ?? d.id}`])), [doctors]);
  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.department_id ?? d.id, d.name || d.department_name || `Dept #${d.department_id ?? d.id}`])), [departments]);
  const statuses = useMemo(() => ["ALL", ...Array.from(new Set(appointments.map((a) => a.status || "SCHEDULED")))], [appointments]);
  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return appointments.filter((a) => {
      const st = a.status || "SCHEDULED";
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (!q) return true;
      return `${patientMap[a.patient_id] || ""} ${doctorMap[a.doctor_id] || ""} ${deptMap[a.department_id] || ""} ${st}`.toLowerCase().includes(q);
    });
  }, [appointments, statusFilter, globalSearch, patientMap, doctorMap, deptMap]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  return (
    <div className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h3 className="text-sm font-semibold text-white">Recent Appointments</h3><p className="text-xs text-slate-400">Live records from /api/appointments</p></div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white">
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 text-slate-400 uppercase">
            <tr><th className="py-2.5 px-3">Patient</th><th className="py-2.5 px-3">Doctor</th><th className="py-2.5 px-3">Department</th><th className="py-2.5 px-3">Date & Time</th><th className="py-2.5 px-3">Status</th><th className="py-2.5 px-3 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.length === 0 ? (
              <tr><td colSpan="6" className="py-6 text-center text-slate-400">No matching appointments found.</td></tr>
            ) : rows.map((a, idx) => {
              const id = a.appointment_id ?? a.id ?? idx;
              return (
                <tr key={id} className="hover:bg-slate-900/50">
                  <td className="py-2.5 px-3 text-white font-medium">{patientMap[a.patient_id] || `#${a.patient_id}`}</td>
                  <td className="py-2.5 px-3 text-slate-300">{doctorMap[a.doctor_id] || `#${a.doctor_id}`}</td>
                  <td className="py-2.5 px-3 text-slate-300">{deptMap[a.department_id] || "-"}</td>
                  <td className="py-2.5 px-3 text-slate-300">{a.appointment_date || a.scheduled_at || "-"}</td>
                  <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full bg-slate-800 text-teal-300">{a.status || "SCHEDULED"}</span></td>
                  <td className="py-2.5 px-3 text-right"><button onClick={onOpenQueue} className="text-teal-300 hover:underline cursor-pointer">Manage</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Page {safePage} of {totalPages}</span>
        <div className="flex gap-2">
          <button disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-2.5 py-1 rounded bg-slate-800 text-white disabled:opacity-40 cursor-pointer">Prev</button>
          <button disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-2.5 py-1 rounded bg-slate-800 text-white disabled:opacity-40 cursor-pointer">Next</button>
        </div>
      </div>
    </div>
  );
}