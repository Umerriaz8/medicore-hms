import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function SettingsPage() {
  const [form, setForm] = useState({
    hospital_name: "MediCore HMS",
    currency: "PKR",
    bed_rate_default: "2500",
    maintenance_mode: "false",
  });
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("hms_token") || "";
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: "Bearer " + token } : {}),
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(API + "/settings", { headers });
        const json = await res.json();
        if (res.ok && Array.isArray(json.data)) {
          const next = { ...form };
          for (const row of json.data) {
            if (row.setting_key in next) next[row.setting_key] = row.setting_value;
          }
          setForm(next);
        }
      } catch (e) {
        setError(e.message);
      }
    })();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaved("");
    setError("");
    try {
      const res = await fetch(API + "/settings", {
        method: "PUT",
        headers,
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to save settings");
      setSaved("Settings saved to database.");
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">System Settings</h1>
        <p className="text-sm text-slate-400">Configure hospital branding, currency, and default billing rates.</p>
      </div>

      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
      {saved && <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{saved}</div>}

      <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Hospital Name</label>
          <input
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            value={form.hospital_name}
            onChange={(e) => setForm({ ...form, hospital_name: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Currency</label>
            <input
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Default Bed Rate / Day</label>
            <input
              type="number"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              value={form.bed_rate_default}
              onChange={(e) => setForm({ ...form, bed_rate_default: e.target.value })}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            id="maint"
            type="checkbox"
            checked={form.maintenance_mode === "true"}
            onChange={(e) => setForm({ ...form, maintenance_mode: e.target.checked ? "true" : "false" })}
          />
          <label htmlFor="maint" className="text-sm text-slate-300">Maintenance mode</label>
        </div>
        <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
          Save Settings
        </button>
      </form>
    </div>
  );
}
