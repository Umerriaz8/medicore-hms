export default function BedOccupancyCard({ beds }) {
  const ready = Boolean(beds && typeof beds.total === "number" && beds.total > 0);
  const pct = ready ? Math.round(((beds.occupied || 0) / beds.total) * 100) : 0;
  return (
    <div className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div><h3 className="text-sm font-semibold text-white">Bed Occupancy Overview</h3><p className="text-xs text-slate-400">Requires GET /api/beds/summary</p></div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-300 border border-teal-500/30">{ready ? `${pct}% Occupied` : "Endpoint Missing"}</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden"><div className="h-full bg-teal-400" style={{ width: `${pct}%` }} /></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[["Total", beds?.total], ["Occupied", beds?.occupied], ["Available", beds?.available], ["Maintenance", beds?.maintenance]].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-slate-900 border border-slate-800 p-3"><div className="text-slate-400">{k}</div><div className="text-lg font-semibold text-white mt-0.5">{v ?? "—"}</div></div>
        ))}
      </div>
    </div>
  );
}