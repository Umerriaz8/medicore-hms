const express = require("express");
const router = express.Router();
const pool = require("../config/db");

async function ensurePharmacyTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pharmacy_items (
      item_id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      sku VARCHAR(60) UNIQUE,
      stock INT NOT NULL DEFAULT 0,
      unit_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
      status VARCHAR(30) NOT NULL DEFAULT 'IN_STOCK',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
}

router.get("/", async (req, res) => {
  try {
    await ensurePharmacyTable();
    const [rows] = await pool.query("SELECT * FROM pharmacy_items ORDER BY item_id DESC");
    return res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("GET /api/pharmacy error:", err.message);
    return res.status(500).json({ status: "error", message: "Failed to load pharmacy inventory" });
  }
});

router.post("/", async (req, res) => {
  try {
    await ensurePharmacyTable();
    const { name, sku = null, stock = 0, unit_price = 0 } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ status: "error", message: "Medicine name is required" });
    }
    const qty = Math.max(0, Number(stock) || 0);
    const price = Math.max(0, Number(unit_price) || 0);
    const status = qty === 0 ? "OUT_OF_STOCK" : qty <= 10 ? "LOW_STOCK" : "IN_STOCK";
    const [result] = await pool.query(
      "INSERT INTO pharmacy_items (name, sku, stock, unit_price, status) VALUES (?, ?, ?, ?, ?)",
      [String(name).trim(), sku ? String(sku).trim() : null, qty, price, status]
    );
    return res.status(201).json({ status: "ok", item_id: result.insertId });
  } catch (err) {
    if (err?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ status: "error", message: "SKU already exists" });
    }
    console.error("POST /api/pharmacy error:", err.message);
    return res.status(500).json({ status: "error", message: "Failed to add medicine" });
  }
});

router.patch("/:id", async (req, res) => {
  try {
    await ensurePharmacyTable();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "Invalid item id" });
    const stock = Math.max(0, Number(req.body?.stock ?? 0));
    const unitPrice = Math.max(0, Number(req.body?.unit_price ?? 0));
    const status = stock === 0 ? "OUT_OF_STOCK" : stock <= 10 ? "LOW_STOCK" : "IN_STOCK";
    const [result] = await pool.query(
      "UPDATE pharmacy_items SET stock = ?, unit_price = ?, status = ? WHERE item_id = ?",
      [stock, unitPrice, status, id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: "Item not found" });
    return res.json({ status: "ok", item_id: id });
  } catch (err) {
    console.error("PATCH /api/pharmacy/:id error:", err.message);
    return res.status(500).json({ status: "error", message: "Failed to update medicine" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await ensurePharmacyTable();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "Invalid item id" });
    const [result] = await pool.query("DELETE FROM pharmacy_items WHERE item_id = ?", [id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Item not found" });
    return res.json({ status: "ok", item_id: id });
  } catch (err) {
    console.error("DELETE /api/pharmacy/:id error:", err.message);
    return res.status(500).json({ status: "error", message: "Failed to delete medicine" });
  }
});

module.exports = router;
