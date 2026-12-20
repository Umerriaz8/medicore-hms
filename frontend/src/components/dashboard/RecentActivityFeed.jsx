export default function RecentActivityFeed({ items }) {
  return (
    <div className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-5 space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-white">Recent Hospital Activity</h3>
        <p className="text-xs text-slate-400">Derived from real DB records (admissions audit log pending)</p>
      </div>
      {!items || items.length === 0 ? (
        <p className="text-xs text-slate-400 py-4">No recent activity items yet.</p>
      ) : (
        <ul className="space-y-2.5">
          {items.slice(0, 6).map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 rounded-xl bg-slate-900/80 border border-slate-800/80 px-3.5 py-2.5 text-xs">
              <div>
                <div className="text-white font-medium">{item.title}</div>
                <div className="text-slate-400">{item.detail}</div>
              </div>
              <span className="text-[11px] text-teal-300 shrink-0">{item.tag}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
