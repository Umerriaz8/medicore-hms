import { Users, Stethoscope, CalendarCheck, BedDouble, DoorOpen, Wallet } from "lucide-react";
const CARDS = [
  { key: "patients", label: "Total Patients", icon: Users },
  { key: "doctors", label: "Total Doctors", icon: Stethoscope },
  { key: "todayAppointments", label: "Today's Appointments", icon: CalendarCheck },
  { key: "admissions", label: "Total Admissions", icon: BedDouble },
  { key: "availableBeds", label: "Available Beds", icon: DoorOpen },
  { key: "monthlyRevenue", label: "Monthly Revenue", icon: Wallet },
];
export default function KpiGrid({ metrics, loading }) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
      {CARDS.map(({ key, label, icon: Icon }) => {
        const item = metrics?.[key] ?? { value: null, note: "Pending API" };
        const hasValue = item.value !== null && item.value !== undefined;
        return (
          <div key={key} className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs uppercase tracking-wider text-slate-400">{label}</span>
              <span className="p-2 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-300"><Icon className="w-4 h-4" /></span>
            </div>
            <div>
              <div className="text-2xl font-semibold text-white tabular-nums">{loading ? "..." : hasValue ? (item.formatted ?? item.value) : "—"}</div>
              <p className="text-[11px] text-slate-400 mt-1 truncate">{item.delta || item.note || "Live DB"}</p>
            </div>
          </div>
        );
      })}
    </section>
  );
}