import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
const PALETTE = ["#14b8a6", "#06b6d4", "#38bdf8", "#34d399", "#f59e0b", "#818cf8"];
function ChartCard({ title, subtitle, data, children }) {
  return (
    <div className="rounded-2xl bg-[#0c1624] border border-slate-800/90 p-5 flex flex-col gap-4">
      <div><h3 className="text-sm font-semibold text-white">{title}</h3><p className="text-xs text-slate-400">{subtitle}</p></div>
      {!data || data.length === 0 ? (
        <div className="h-56 rounded-xl border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-400 px-4 text-center">No historical records returned by current API endpoints yet.</div>
      ) : (<div className="h-56 w-full">{children}</div>)}
    </div>
  );
}
export default function AnalyticsCharts({ registrations, appointmentsByStatus, revenueSeries, departmentDist }) {
  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <ChartCard title="Patient Registration Trend" subtitle="From existing patient records" data={registrations}>
        <ResponsiveContainer width="100%" height="100%"><AreaChart data={registrations}><CartesianGrid stroke="#1e293b" strokeDasharray="3 3" /><XAxis dataKey="label" stroke="#94a3b8" fontSize={11} /><YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#fff" }} /><Area type="monotone" dataKey="count" stroke="#14b8a6" fill="#14b8a6" fillOpacity={0.2} /></AreaChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Appointment Statistics" subtitle="Grouped by appointment status" data={appointmentsByStatus}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={appointmentsByStatus}><CartesianGrid stroke="#1e293b" strokeDasharray="3 3" /><XAxis dataKey="status" stroke="#94a3b8" fontSize={11} /><YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} /><Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#fff" }} /><Bar dataKey="count" fill="#06b6d4" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Revenue Trend" subtitle="Completed payments grouped by month" data={revenueSeries}>
        <ResponsiveContainer width="100%" height="100%"><AreaChart data={revenueSeries}><CartesianGrid stroke="#1e293b" strokeDasharray="3 3" /><XAxis dataKey="label" stroke="#94a3b8" fontSize={11} /><YAxis stroke="#94a3b8" fontSize={11} /><Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#fff" }} /><Area type="monotone" dataKey="amount" stroke="#2dd4bf" fill="#0d9488" fillOpacity={0.25} /></AreaChart></ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Department-wise Distribution" subtitle="Doctors mapped across departments" data={departmentDist}>
        <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={departmentDist} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>{departmentDist?.map((entry, idx) => (<Cell key={entry.name ?? idx} fill={PALETTE[idx % PALETTE.length]} />))}</Pie><Tooltip contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#fff" }} /></PieChart></ResponsiveContainer>
      </ChartCard>
    </section>
  );
}