import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function PharmacyPage() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [stock, setStock] = useState("25");
  const [unitPrice, setUnitPrice] = useState("150");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("hms_token") || "";
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: "Bearer " + token } : {}),
  };

  async function loadItems() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API + "/pharmacy", { headers });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to load pharmacy items");
      setItems(Array.isArray(json.data) ? json.data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(API + "/pharmacy", {
        method: "POST",
        headers,
        body: JSON.stringify({
          name,
          sku: sku || null,
          stock: Number(stock || 0),
          unit_price: Number(unitPrice || 0),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to add item");
      setName("");
      setSku("");
      await loadItems();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleAdjustStock(item, delta) {
    const nextStock = Math.max(0, Number(item.stock || 0) + delta);
    try {
      const res = await fetch(API + "/pharmacy/" + item.item_id, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ stock: nextStock, unit_price: item.unit_price }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to update stock");
      await loadItems();
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleDelete(id) {
    try {
      const res = await fetch(API + "/pharmacy/" + id, { method: "DELETE", headers });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to delete item");
      await loadItems();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Pharmacy Inventory</h1>
        <p className="text-sm text-slate-400">Manage medicines, stock levels, pricing, and availability.</p>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 md:grid-cols-5">
        <input
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          placeholder="Medicine name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          placeholder="SKU (optional)"
          value={sku}
          onChange={(e) => setSku(e.target.value)}
        />
        <input
          type="number"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          placeholder="Stock"
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
        <input
          type="number"
          step="0.01"
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          placeholder="Unit price"
          value={unitPrice}
          onChange={(e) => setUnitPrice(e.target.value)}
        />
        <button className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500">
          Add Medicine
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th className="px-4 py-3">Medicine</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading ? (
              <tr><td colSpan="6" className="px-4 py-6 text-center text-slate-400">Loading...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan="6" className="px-4 py-6 text-center text-slate-400">No medicines added yet.</td></tr>
            ) : (
              items.map((item) => (
                <tr key={item.item_id}>
                  <td className="px-4 py-3 text-white">{item.name}</td>
                  <td className="px-4 py-3 text-slate-400">{item.sku || "-"}</td>
                  <td className="px-4 py-3 text-white">{item.stock}</td>
                  <td className="px-4 py-3 text-slate-300">Rs {Number(item.unit_price || 0).toFixed(2)}</td>
                  <td className="px-4 py-3 text-xs text-amber-300">{item.status}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button onClick={() => handleAdjustStock(item, 10)} className="rounded bg-slate-800 px-2.5 py-1 text-xs text-white hover:bg-slate-700">+10</button>
                    <button onClick={() => handleAdjustStock(item, -1)} className="rounded bg-slate-800 px-2.5 py-1 text-xs text-white hover:bg-slate-700">-1</button>
                    <button onClick={() => handleDelete(item.item_id)} className="rounded bg-rose-600/80 px-2.5 py-1 text-xs text-white hover:bg-rose-600">Delete</button>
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
