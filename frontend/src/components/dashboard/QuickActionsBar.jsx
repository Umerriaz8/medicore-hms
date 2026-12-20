import { UserPlus, CalendarPlus, Stethoscope, BedDouble, Receipt } from "lucide-react";
export default function QuickActionsBar({ onNavigate, onPlannedAction }) {
  const actions = [
    { label: "Register Patient", icon: UserPlus, path: "/patients", ready: true },
    { label: "Book Appointment", icon: CalendarPlus, path: "/appointments", ready: true },
    { label: "Add Doctor", icon: Stethoscope, path: "/doctors", ready: true },
    { label: "Create Admission", icon: BedDouble, path: "/admissions", ready: false },
    { label: "Create Invoice", icon: Receipt, path: "/invoices", ready: true },
  ];
  return (
    <div className="flex flex-wrap gap-2.5">
      {actions.map(({ label, icon: Icon, path, ready }) => (
        <button key={label} type="button" onClick={() => { if (/admission/i.test(label) && onPlannedAction) { onPlannedAction(label); } else if (ready) { onNavigate(path); } else { onPlannedAction(label); } }}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition cursor-pointer ${ready ? "bg-teal-500/15 hover:bg-teal-500/25 text-teal-200 border-teal-500/30" : "bg-slate-900/70 text-slate-400 border-slate-800 hover:border-slate-700"}`}>
          <Icon className="w-3.5 h-3.5" /><span>{label}</span>
          {(!ready && !/admission/i.test(label)) && <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">Planned</span>}
        </button>
      ))}
    </div>
  );
}
