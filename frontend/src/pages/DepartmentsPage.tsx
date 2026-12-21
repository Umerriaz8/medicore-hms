import React, { useEffect, useMemo, useState } from "react";

export interface Department {
  department_id: number;
  code: string;
  name: string;
  description?: string | null;
  is_active?: boolean;
  doctors_count?: number;
  encounters_count?: number;
}

const API_BASE = import.meta.env.VITE_API_URL || "https://medicore-hms-production.up.railway.app";

export default function DepartmentsPage() {
  const handleDeleteDepartment = async (dept) => {
    const id = dept?.id ?? dept?.department_id;
    if (!id) return;
    if (!window.confirm(`Delete department #${id}?`)) return;
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("accessToken");
      const rawBase = (import.meta?.env?.VITE_API_URL || "").replace(/\/$/, "");
      const base = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
      const res = await fetch(`${base}/departments/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Delete failed (${res.status})`);
      setDepartments((prev) => prev.filter((item) => (item.id ?? item.department_id) !== id));
    } catch (err) {
      console.error(err);
      alert(err?.message || "Failed to delete department");
    }
  };

  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem("hms_token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const loadDepartments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/departments`, { headers: getHeaders() });
      if (!res.ok) throw new Error(`Failed to load departments (${res.status})`);
      const data = await res.json();
      setDepartments(Array.isArray(data) ? data : data.data || []);
    } catch (err: any) {
      setError(err.message || "Error loading departments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setCode("");
    setName("");
    setDescription("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    setSaving(true);
    setError(null);

    try {
      const url = editingId
        ? `${API_BASE}/api/departments/${editingId}`
        : `${API_BASE}/api/departments`;
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim() || null,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Save failed (${res.status})`);
      }

      resetForm();
      await loadDepartments();
    } catch (err: any) {
      setError(err.message || "Could not save department");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (dept: Department) => {
    setEditingId(dept.department_id);
    setCode(dept.code);
    setName(dept.name);
    setDescription(dept.description || "");
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.code.toLowerCase().includes(q) ||
        (d.description || "").toLowerCase().includes(q)
    );
  }, [departments, search]);

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Departments</h1>
          <p className="text-sm text-slate-400">
            Manage clinical units, department codes, and ward mapping
          </p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search code or department..."
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-teal-400"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:grid-cols-4"
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code (e.g. CARD)"
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Department name"
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update" : "Add Unit"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                  Loading departments...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                  No departments found.
                </td>
              </tr>
            ) : (
              filtered.map((dept) => (
                <tr key={dept.department_id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-mono text-teal-300">{dept.code}</td>
                  <td className="px-4 py-3 font-medium">{dept.name}</td>
                  <td className="px-4 py-3 text-slate-400">{dept.description || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => startEdit(dept)}
                      className="rounded-md border border-slate-700 px-3 py-1 text-xs hover:border-teal-400"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
