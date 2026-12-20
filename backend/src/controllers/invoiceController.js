const pool = require("../config/db");

let cachedColumns = null;
async function getInvoiceColumns() {
  if (cachedColumns) return cachedColumns;
  const [rows] = await pool.query("SHOW COLUMNS FROM invoices");
  cachedColumns = new Set(rows.map((r) => r.Field));
  return cachedColumns;
}

exports.getAllInvoices = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        i.*,
        CONCAT(p.first_name, ' ', p.last_name) AS patient_name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.patient_id
      ORDER BY i.invoice_id DESC
    `);
    res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("getAllInvoices error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch invoices" });
  }
};

exports.getInvoiceById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        i.*,
        CONCAT(p.first_name, ' ', p.last_name) AS patient_name
      FROM invoices i
      JOIN patients p ON i.patient_id = p.patient_id
      WHERE i.invoice_id = ?
      `,
      [req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "Invoice not found" });
    }
    const [items] = await pool.query(
      "SELECT * FROM invoice_items WHERE invoice_id = ?",
      [req.params.id]
    );
    res.json({ status: "ok", data: { ...rows[0], items } });
  } catch (err) {
    console.error("getInvoiceById error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch invoice" });
  }
};

exports.createInvoice = async (req, res) => {
  try {
    const cols = await getInvoiceColumns();
    const {
      invoice_number,
      patient_id,
      encounter_id = null,
      admission_id = null,
      subtotal = 0,
      discount_amount = 0,
      tax_amount = 0,
      total_amount,
      status
    } = req.body;

    if (!patient_id) {
      return res.status(400).json({ status: "error", message: "patient_id is required" });
    }

    const sub = Number(subtotal) || 0;
    const disc = Number(discount_amount) || 0;
    const tax = Number(tax_amount) || 0;
    const total = total_amount !== undefined ? Number(total_amount) : Math.max(0, sub - disc + tax);
    const invNo = invoice_number || `INV-${Date.now()}`;

    const fields = ["invoice_number", "patient_id", "encounter_id", "admission_id", "subtotal", "discount_amount", "tax_amount", "total_amount"];
    const values = [invNo, patient_id, encounter_id, admission_id, sub, disc, tax, total];

    if (cols.has("status") && status) {
      fields.push("status");
      values.push(status);
    }

    const placeholders = fields.map(() => "?").join(", ");
    const [result] = await pool.query(
      `INSERT INTO invoices (${fields.join(", ")}) VALUES (${placeholders})`,
      values
    );

    res.status(201).json({
      status: "ok",
      invoice_id: result.insertId,
      invoice_number: invNo,
      total_amount: total,
      message: "Invoice created"
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        status: "error",
        message: "Invalid patient_id, encounter_id, or admission_id",
        detail: err.sqlMessage,
      });
    }
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ status: "error", message: "Duplicate invoice_number" });
    }
    console.error("createInvoice error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to create invoice" });
  }
};

exports.updateInvoice = async (req, res) => {
  try {
    const cols = await getInvoiceColumns();
    const { subtotal, discount_amount, tax_amount, total_amount, status } = req.body;

    const updates = [];
    const params = [];

    if (subtotal !== undefined) { updates.push("subtotal = ?"); params.push(Number(subtotal)); }
    if (discount_amount !== undefined) { updates.push("discount_amount = ?"); params.push(Number(discount_amount)); }
    if (tax_amount !== undefined) { updates.push("tax_amount = ?"); params.push(Number(tax_amount)); }
    if (total_amount !== undefined) { updates.push("total_amount = ?"); params.push(Number(total_amount)); }
    if (cols.has("status") && status !== undefined) { updates.push("status = ?"); params.push(status); }

    if (!updates.length) {
      return res.status(400).json({ status: "error", message: "No valid fields to update" });
    }

    params.push(req.params.id);
    const [result] = await pool.query(
      `UPDATE invoices SET ${updates.join(", ")} WHERE invoice_id = ?`,
      params
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Invoice not found" });
    }
    res.json({ status: "ok", message: "Invoice updated" });
  } catch (err) {
    console.error("updateInvoice error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to update invoice" });
  }
};

exports.deleteInvoice = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM invoices WHERE invoice_id = ?",
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Invoice not found" });
    }
    res.json({ status: "ok", message: "Invoice deleted" });
  } catch (err) {
    console.error("deleteInvoice error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to delete invoice" });
  }
};
