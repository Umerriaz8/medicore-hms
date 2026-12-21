import React, { useEffect, useMemo, useState } from "react";

export interface BedRecord {
  bed_id: number;
  bed_code: string;
  department_id?: number;
  ward_name: string;
  bed_type: string;
  status: "AVAILABLE" | "OCCUPIED" | "MAINTENANCE" | string;
  daily_rate: number | string;
}

export interface AdmissionRecord {
  admission_id: number;
  patient_id: number;
  patient_name?: string;
  bed_id: number;
  bed_code?: string;
  doctor_id?: number;
  status: "ADMITTED" | "DISCHARGED" | string;
  admitted_at?: string;
}

const API_BASE =
  import.meta.env.VITE_API_URL || "https://medicore-hms-production.up.railway.app";

export default function AdmissionsPage() {

  const apiUrl = (path: string) => {
    const raw = (API_BASE || import.meta?.env?.VITE_API_URL || "").replace(/\/+$/, "");
    const base = raw.endsWith("/api") ? raw : `${raw}/api`;
    return `${base}${path}`;
  };
    const authHeaders = () => {
    const token =
      localStorage.getItem("hms_token") ||
      sessionStorage.getItem("hms_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      "";
    const clean = String(token).replace(/^Bearer\s+/i, "").trim();
    return clean ? { Authorization: `Bearer ${clean}` } : {};
  };

  const handleDischargeAdmission = async (adm: any) => {
    const id = adm?.admission_id ?? adm?.id;
    if (!id || !window.confirm(`Discharge admission #${id}?`)) return;
    try {
      const res = await fetch(apiUrl(`/admissions/${id}/discharge`), {
        method: "PATCH",
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Discharge failed (${res.status})`);
      if (typeof loadData === "function") await loadData();
      else if (typeof fetchAdmissions === "function") await fetchAdmissions();
      else window.location.reload();
    } catch (err: any) {
      alert(err?.message || "Failed to discharge admission");
    }
  };

  const handleDeleteAdmission = async (adm: any) => {
    const id = adm?.admission_id ?? adm?.id;
    if (!id || !window.confirm(`Delete admission #${id}?`)) return;
    try {
      const res = await fetch(apiUrl(`/admissions/${id}`), {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Delete failed (${res.status})`);
      if (typeof loadData === "function") await loadData();
      else if (typeof fetchAdmissions === "function") await fetchAdmissions();
      else window.location.reload();
    } catch (err: any) {
      alert(err?.message || "Failed to delete admission");
    }
  };

  const [beds, setBeds] = useState<BedRecord[]>([]);
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [wardFilter, setWardFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [bedId, setBedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getHeaders = () => {
    const token = localStorage.getItem("hms_token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [bedsRes, admRes] = await Promise.all([
        fetch(`${API_BASE}/api/beds`, { headers: getHeaders() }),
        fetch(`${API_BASE}/api/admissions`, { headers: getHeaders() }).catch(() => null),
      ]);

      if (!bedsRes.ok) throw new Error(`Failed to load beds (${bedsRes.status})`);
      const bedsJson = await bedsRes.json();
      setBeds(Array.isArray(bedsJson) ? bedsJson : bedsJson.data || []);

      if (admRes && admRes.ok) {
        const admJson = await admRes.json();
        setAdmissions(Array.isArray(admJson) ? admJson : admJson.data || []);
      }
    } catch (err: any) {
      setError(err.message || "Error loading admissions & beds");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const wards = useMemo(() => {
    const unique = Array.from(new Set(beds.map((b) => b.ward_name).filter(Boolean)));
    return ["ALL", ...unique];
  }, [beds]);

  const availableBeds = useMemo(
    () => beds.filter((b) => b.status === "AVAILABLE"),
    [beds]
  );

  const filteredBeds = useMemo(() => {
    return beds.filter((b) => {
      const wardOk = wardFilter === "ALL" || b.ward_name === wardFilter;
      const statusOk = statusFilter === "ALL" || b.status === statusFilter;
      return wardOk && statusOk;
    });
  }, [beds, wardFilter, statusFilter]);

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !bedId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/admissions`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          patient_id: Number(patientId),
          doctor_id: doctorId ? Number(doctorId) : null,
          bed_id: Number(bedId),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || `Admit failed (${res.status})`);
      }
      setPatientId("");
      setDoctorId("");
      setBedId("");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Could not create admission");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDischarge = async (admissionId: number) => {
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/admissions/${admissionId}/discharge`, {
        method: "PATCH",
        headers: getHeaders(),
      });
      if (!res.ok) throw new Error(`Discharge failed (${res.status})`);
      await loadData();
    } catch (err: any) {
      setError(err.message || "Could not discharge patient");
    }
  };

  const occupiedCount = beds.filter((b) => b.status === "OCCUPIED").length;

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Admissions &amp; Beds</h1>
          <p className="text-sm text-slate-400">
            Total: {beds.length} • Available: {availableBeds.length} • Occupied: {occupiedCount}
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          >
            {wards.map((w) => (
              <option key={w} value={w}>
                Ward: {w}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="OCCUPIED">OCCUPIED</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form
        onSubmit={handleAdmit}
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:grid-cols-4"
      >
        <input
          type="number"
          value={patientId}
          onChange={(e) => setPatientId(e.target.value)}
          placeholder="Patient ID"
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        />
        <input
          type="number"
          value={doctorId}
          onChange={(e) => setDoctorId(e.target.value)}
          placeholder="Doctor ID (optional)"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        />
        <select
          value={bedId}
          onChange={(e) => setBedId(e.target.value)}
          required
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        >
          <option value="">Select available bed</option>
          {availableBeds.map((b) => (
            <option key={b.bed_id} value={b.bed_id}>
              {b.bed_code} — {b.ward_name} (Rs {b.daily_rate}/day)
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-teal-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-50"
        >
          {submitting ? "Admitting..." : "Admit Patient"}
        </button>
      </form>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <h2 className="mb-3 text-base font-semibold">Active Admissions</h2>
        {admissions.length === 0 ? (
          <p className="text-sm text-slate-400">No active admissions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Patient</th>
                  <th className="py-2 pr-4">Bed</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {admissions.map((adm) => (
                  <tr key={adm.admission_id}>
                    <td className="py-2 pr-4 font-mono">#{adm.admission_id}</td>
                    <td className="py-2 pr-4">
                      {adm.patient_name || `Patient #${adm.patient_id}`}
                    </td>
                    <td className="py-2 pr-4 font-mono">
                      {adm.bed_code || `Bed #${adm.bed_id}`}
                    </td>
                    <td className="py-2 pr-4">{adm.status}</td>
                    <td className="py-2 text-right">
                      {adm.status !== "DISCHARGED" && (
                        <button
                          onClick={() => handleDischarge(adm.admission_id)}
                          className="rounded-md border border-slate-700 px-3 py-1 text-xs hover:border-teal-400"
                        >
                          Discharge
                        </button>
                      )}
                    </td>
                  
        <td className="px-3 py-2 text-right space-x-2">
          {adm.status !== "DISCHARGED" && (
            <button type="button" onClick={() => handleDischargeAdmission(adm)} className="rounded border border-amber-500/40 px-2 py-1 text-xs text-amber-300 hover:bg-amber-500/10">Discharge</button>
          )}
          <button type="button" onClick={() => handleDeleteAdmission(adm)} className="rounded border border-rose-500/40 px-2 py-1 text-xs text-rose-300 hover:bg-rose-500/10">Delete</button>
        </td>
      </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
        {loading ? (
          <p className="col-span-full text-sm text-slate-400">Loading beds...</p>
        ) : (
          filteredBeds.slice(0, 60).map((bed) => (
            <div
              key={bed.bed_id}
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-semibold text-teal-300">{bed.bed_code}</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px]">
                  {bed.status}
                </span>
              </div>
              <div className="mt-1 text-slate-300">{bed.ward_name}</div>
              <div className="text-slate-500">Rs {bed.daily_rate}/day</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
