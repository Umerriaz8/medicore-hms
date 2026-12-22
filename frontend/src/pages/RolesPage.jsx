import { useEffect, useState } from "react";
import api from "../api/client";


export default function RolesPage() {
  const [roles, setRoles] = useState([]);
  const [roleName, setRoleName] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");


  async function loadRoles() {
    setError("");
    try {
      const { data: json } = await api.get("/roles");
      setRoles(Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : []);
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    }
  }

  useEffect(() => {
    loadRoles();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setStatus("");
    try {
      await api.post("/roles", { role_name: roleName.trim().toUpperCase(), name: roleName.trim().toUpperCase() });
      setRoleName("");
      setStatus("Role created");
      await loadRoles();
    } catch (e) {
      setError(e.response?.data?.message || e.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Roles & Access</h1>
        <p className="text-sm text-slate-400">View configured RBAC roles and add new system roles.</p>
      </div>

      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
      {status && <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{status}</div>}

      <form onSubmit={handleCreate} className="flex gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <input
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          placeholder="New role name (e.g. PHARMACIST, AUDITOR)"
          value={roleName}
          onChange={(e) => setRoleName(e.target.value)}
          required
        />
        <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
          Create Role
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {roles.map((r, idx) => {
          const label = r.role_name || r.name || r.title || JSON.stringify(r);
          return (
            <div key={r.role_id || r.id || idx} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-sm font-semibold text-white">{label}</div>
              <div className="mt-1 text-xs text-slate-400">ID: {r.role_id || r.id || idx + 1}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
