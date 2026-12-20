import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";

function extractRows(response) {
  const body = response?.data;
  const value = body?.data ?? body?.items ?? body;
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.rows)) return value.rows;
  if (Array.isArray(value?.items)) return value.items;
  return [];
}

function statusPillClass(status) {
  const s = String(status ?? "").toLowerCase();
  if (["completed", "paid", "done"].includes(s)) {
    return "border-emerald-400/30 bg-emerald-400/10 text-emerald-300";
  }
  if (["cancelled", "canceled", "failed", "no_show"].includes(s)) {
    return "border-rose-400/30 bg-rose-400/10 text-rose-300";
  }
  if (["in_progress", "checked_in", "pending"].includes(s)) {
    return "border-amber-400/30 bg-amber-400/10 text-amber-300";
  }
  return "border-teal-400/30 bg-teal-400/10 text-teal-300";
}

function Card({ title, value, subtitle, badge }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 backdrop-blur-xl transition hover:border-teal-400/40">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-slate-400">{title}</span>
        <span className="rounded-md border border-teal-400/20 bg-teal-400/10 px-2 py-1 text-[10px] font-medium text-teal-300">
          {badge}
        </span>
      </div>
      <div className="mt-4 text-3xl font-semibold text-white">{value}</div>
      <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}

function Occupancy({ total, occupied }) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeOccupied = Math.min(safeTotal, Math.max(0, Number(occupied) || 0));
  const available = Math.max(0, safeTotal - safeOccupied);
  const pct = safeTotal > 0 ? Math.min(100, Math.round((safeOccupied / safeTotal) * 100)) : 0;

  return (
    <div className="flex flex-wrap items-center justify-center gap-5 py-2">
      <div
        className="grid h-24 w-24 place-items-center rounded-full"
        style={{
          background: `conic-gradient(#2dd4bf ${pct}%, #263449 ${pct}% 100%)`
        }}
      >
        <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-[#0d1728]">
          <strong className="text-lg font-bold text-white">{pct}%</strong>
          <span className="text-[10px] text-slate-400">Occupied</span>
        </div>
      </div>
      <div className="space-y-3 text-sm">
        <p className="text-slate-300">Occupied: <b className="text-white">{safeOccupied}</b></p>
        <p className="text-slate-300">Available: <b className="text-white">{available}</b></p>
        <p className="text-slate-300">Total beds: <b className="text-white">{safeTotal}</b></p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [data, setData] = useState({
    patients: [],
    doctors: [],
    appointments: [],
    admissions: [],
    payments: [],
    departments: [],
    encounters: [],
    beds: null
  });
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const endpoints = [
      ["patients", "/patients"],
      ["doctors", "/doctors"],
      ["appointments", "/appointments"],
      ["admissions", "/admissions"],
      ["payments", "/payments"],
      ["departments", "/departments"],
      ["encounters", "/encounters"],
      ["beds", "/beds/summary"]
    ];

    Promise.all(
      endpoints.map(async ([key, url]) => {
        try {
          const response = await api.get(url);
          return {
            key,
            value: key === "beds"
              ? (response.data?.data ?? response.data)
              : extractRows(response),
            error: null
          };
        } catch (error) {
          const status = error.response?.status;
          const isOptional = key === "encounters" && status === 404;
          return {
            key,
            value: key === "beds" ? null : [],
            error: isOptional ? null : `${url}: ${status ?? error.message}`
          };
        }
      })
    ).then(results => {
      if (!active) return;

      const next = {};
      const failed = [];

      results.forEach(result => {
        next[result.key] = result.value;
        if (result.error) failed.push(result.error);
      });

      setData(prev => ({ ...prev, ...next }));
      setErrors(failed);
      setLoading(false);
    });

    return () => { active = false; };
  }, []);

  const stats = useMemo(() => {
    const deptDoctorMap = new Map();
    (data.doctors || []).forEach(d => {
      const key = String(d.department_id ?? d.dept_id ?? d.department ?? d.specialty ?? "").trim().toLowerCase();
      if (key) deptDoctorMap.set(key, (deptDoctorMap.get(key) || 0) + 1);
    });
    const activeDoctors = data.doctors.filter(d => { const s = String(d.status ?? d.is_active ?? "active").toLowerCase(); return !["inactive","disabled","0","false","suspended"].includes(s); });

    const paidPayments = data.payments.filter(p => ["paid", "completed", "success", "settled"].includes(String(p.status ?? "paid").toLowerCase())); const effectivePayments = paidPayments.length > 0 ? paidPayments : data.payments;

    const revenue = effectivePayments.reduce((sum, p) => sum + Number(p.amount ?? p.paid_amount ?? p.total_amount ?? 0), 0);

    const hasBedTotals =
      data.beds &&
      typeof data.beds === "object" &&
      (data.beds.total_beds !== undefined || data.beds.total !== undefined);

    const totalBeds = Number(data.beds?.total_beds ?? data.beds?.total ?? 0);
    const availableBeds = Number(data.beds?.available_beds ?? data.beds?.available ?? 0);
    const occupiedBeds = hasBedTotals ? Math.max(0, totalBeds - availableBeds) : null;

    const deptCounts = new Map();
    data.encounters.forEach(e => {
      const id = e.department_id ?? e.dept_id;
      if (id !== undefined && id !== null) {
        deptCounts.set(String(id), (deptCounts.get(String(id)) ?? 0) + 1);
      }
    });

    const departmentsWithLoad = data.departments.map((d, i) => {
      const id = d.department_id ?? d.id ?? i;
      const encCount = deptCounts.get(String(id)) ?? 0;
      const docCount = data.doctors.filter(
        doc => String(doc.department_id ?? doc.dept_id ?? "") === String(id)
      ).length;
      return {
        id,
        name: d.department_name ?? d.name ?? `Department ${i + 1}`,
        encCount,
        docCount
      };
    });

    return {
      patients: data.patients.length,
      doctors: activeDoctors.length,
      appointments: data.appointments.length,
      admissions: data.admissions.length,
      revenue,
      hasBedTotals,
      totalBeds,
      occupiedBeds,
      departmentsWithLoad
    };
  }, [data]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = !q
      ? data.appointments
      : data.appointments.filter(a =>
          [
            a.patient_name,
            a.doctor_name,
            a.status,
            a.patient_id,
            a.doctor_id
          ]
            .filter(Boolean)
            .some(v => String(v).toLowerCase().includes(q))
        );
    return list.slice(0, 6);
  }, [data.appointments, search]);

  const money = new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0
  });

  const actions = [
    ["Register Patient", "/patients"],
    ["Add Doctor", "/doctors"],
    ["Book Appointment", "/appointments"],
    ["New Encounter", "/encounters"],
    ["Generate Invoice", "/invoices"],
    ["Record Payment", "/payments"]
  ];

  return (
    <div className="space-y-6">

      <section className="relative overflow-visible rounded-2xl border border-teal-400/15 bg-gradient-to-br from-[#102a42] via-[#0d1b30] to-[#071321] p-7 shadow-xl">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="rounded-full border border-teal-400/20 bg-teal-400/10 px-3 py-1 text-xs font-semibold tracking-wider text-teal-300">
              MEDICORE CLINICAL OS
            </span>
            <h1 className="mt-4 text-3xl font-bold text-white">
              Hospital Dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Hospital operations and management overview
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {new Date().toLocaleDateString("en-PK", {
                weekday: "long", year: "numeric", month: "long", day: "numeric"
              })}
            </p>
          </div>
          <div className="w-full md:w-72">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Filter appointments (patient, doctor, status)..."
              className="w-full rounded-xl border border-white/15 bg-slate-950/60 px-3.5 py-2.5 text-xs text-white placeholder-slate-400 outline-none focus:border-teal-400/60"
            />
          </div>
        </div>
      </section>

      {errors.length > 0 && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4">
          <p className="font-semibold text-amber-300">Some dashboard data could not load</p>
          <ul className="mt-2 space-y-1 text-xs text-amber-200">
            {errors.map(e => <li key={e}>{e}</li>)}
          </ul>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card title="Total Patients"
          value={loading ? "..." : stats.patients}
          subtitle="Patient records" badge="PATIENTS" />
        <Card title="Active Doctors"
          value={loading ? "..." : stats.doctors}
          subtitle="Doctors with active status" badge="MEDICAL" />
        <Card title="Appointments"
          value={loading ? "..." : stats.appointments}
          subtitle="Appointment records" badge="QUEUE" />
        <Card title="Admissions"
          value={loading ? "..." : stats.admissions}
          subtitle="Admission records" badge="WARD" />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">

        <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h2 className="font-semibold text-white">Bed Occupancy</h2>
          {loading ? (
            <p className="py-12 text-center text-slate-400">Loading...</p>
          ) : stats.hasBedTotals && stats.totalBeds > 0 ? (
            <Occupancy
              total={stats.totalBeds}
              occupied={stats.occupiedBeds}
            />
          ) : (
            <p className="py-12 text-center text-slate-400">
              Bed summary API unavailable or zero beds configured. Occupancy cannot be verified.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h2 className="font-semibold text-white">Payment Overview</h2>
          <div className="mt-6 text-3xl font-bold text-teal-300">
            {loading ? "..." : money.format(stats.revenue)}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Paid/settled payments sum
          </p>
          <p className="mt-5 text-sm text-slate-300">
            Payment records: {loading ? "..." : data.payments.length}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-white">Recent Appointments</h2>
            <button onClick={() => navigate("/appointments")}
              className="text-xs text-teal-300 hover:underline">
              View All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-slate-400">
                <tr>
                  <th className="p-3">Patient</th>
                  <th className="p-3">Doctor</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr><td colSpan="4" className="p-5 text-center text-slate-400">Loading...</td></tr>
                ) : filteredAppointments.length === 0 ? (
                  <tr><td colSpan="4" className="p-5 text-center text-slate-400">No matching appointments found.</td></tr>
                ) : filteredAppointments.map((a, i) => {
                  const st = a.status ?? "Scheduled";
                  return (
                    <tr key={a.appointment_id ?? a.id ?? i}>
                      <td className="p-3 text-white">{a.patient_name ?? `Patient #${a.patient_id ?? "-"}`}</td>
                      <td className="p-3 text-slate-300">{a.doctor_name ?? `Doctor #${a.doctor_id ?? "-"}`}</td>
                      <td className="p-3 text-slate-400">{String(a.appointment_date ?? a.date ?? "-").slice(0, 10)}</td>
                      <td className="p-3">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusPillClass(st)}`}>
                          {st}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h2 className="mb-4 font-semibold text-white">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {actions.map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left text-xs text-slate-200 transition hover:border-teal-400/40 hover:bg-teal-400/10">
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <h2 className="font-semibold text-white">Department Overview</h2>
        <p className="mt-2 text-xs text-slate-400">
          Registered departments: {loading ? "..." : stats.departmentsWithLoad.length}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.departmentsWithLoad.map(d => (
            <div key={d.id}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
              <p className="text-sm font-medium text-slate-100">{d.name}</p>
              <p className="mt-1 text-xs text-slate-400">
                {d.encCount} encounters • {d.docCount} doctors
              </p>
            </div>
          ))}
        </div>
        {!loading && stats.departmentsWithLoad.length === 0 && (
          <p className="mt-4 text-sm text-slate-400">No department data available.</p>
        )}
      </section>

    </div>
  );
}




