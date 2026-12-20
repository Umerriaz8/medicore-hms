export default function AlertsPanel({ upcomingAppointments, pendingInvoices, endpointsStatus }) {
  return (
    <div className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-white">Operational Alerts</h3>
        <p className="text-xs text-slate-400">Only API-backed items are shown; missing endpoints are explicitly flagged</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-1.5">
          <div className="font-medium text-teal-300">Upcoming Appointments ({upcomingAppointments?.length || 0})</div>
          {(upcomingAppointments || []).slice(0, 3).map((a, i) => (
            <div key={a.appointment_id ?? a.id ?? i} className="text-slate-300 truncate">
              {a.appointment_date || a.scheduled_at || "Scheduled"} — {a.status || "SCHEDULED"}
            </div>
          ))}
          {(!upcomingAppointments || upcomingAppointments.length === 0) && <div className="text-slate-400">No upcoming appointments.</div>}
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-1.5">
          <div className="font-medium text-amber-300">Pending / Unpaid Invoices ({pendingInvoices?.length || 0})</div>
          {(pendingInvoices || []).slice(0, 3).map((inv, i) => (
            <div key={inv.invoice_id ?? inv.id ?? i} className="text-slate-300 truncate">
              {inv.invoice_number || `#${inv.invoice_id ?? inv.id}`} — {inv.status || "PENDING"}
            </div>
          ))}
          {(!pendingInvoices || pendingInvoices.length === 0) && <div className="text-slate-400">No pending invoices.</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        {[
          ["Low Medicine Stock", endpointsStatus?.pharmacy],
          ["Medicine Expiry Alerts", endpointsStatus?.pharmacy],
          ["Pending Lab Results", endpointsStatus?.labs],
        ].map(([label, available]) => (
          <div key={label} className="rounded-xl border border-dashed border-slate-800 p-3 text-slate-400">
            <div className="font-medium text-slate-300">{label}</div>
            <div className="text-[11px] mt-0.5">{available ? "Connected" : "Endpoint not available yet"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
