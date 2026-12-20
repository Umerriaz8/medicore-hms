const pool = require("../config/db");

let cachedPayCols = null;
async function getPaymentColumns() {
  if (cachedPayCols) return cachedPayCols;
  const [rows] = await pool.query("SHOW COLUMNS FROM payments");
  cachedPayCols = new Set(rows.map((r) => r.Field));
  return cachedPayCols;
}

exports.getAllPayments = async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM payments ORDER BY 1 DESC");
    res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("getAllPayments error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch payments" });
  }
};

exports.getPaymentById = async (req, res) => {
  try {
    const cols = await getPaymentColumns();
    const pk = cols.has("payment_id") ? "payment_id" : [...cols][0];
    const [rows] = await pool.query(`SELECT * FROM payments WHERE ${pk} = ?`, [req.params.id]);
    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "Payment not found" });
    }
    res.json({ status: "ok", data: rows[0] });
  } catch (err) {
    console.error("getPaymentById error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch payment" });
  }
};

exports.createPayment = async (req, res) => {
  try {
    const cols = await getPaymentColumns();
    const body = req.body || {};
    const fields = [];
    const values = [];

    for (const key of Object.keys(body)) {
      if (cols.has(key) && body[key] !== undefined) {
        fields.push(key);
        values.push(body[key]);
      }
    }

    if (!fields.length) {
      return res.status(400).json({ status: "error", message: "No valid payment fields provided" });
    }

    const placeholders = fields.map(() => "?").join(", ");
    const [result] = await pool.query(
      `INSERT INTO payments (${fields.join(", ")}) VALUES (${placeholders})`,
      values
    );

    res.status(201).json({
      status: "ok",
      payment_id: result.insertId,
      message: "Payment recorded"
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ status: "error", message: "Invalid foreign key reference in payment" });
    }
    console.error("createPayment error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to record payment" });
  }
};

exports.deletePayment = async (req, res) => {
  try {
    const cols = await getPaymentColumns();
    const pk = cols.has("payment_id") ? "payment_id" : [...cols][0];
    const [result] = await pool.query(`DELETE FROM payments WHERE ${pk} = ?`, [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Payment not found" });
    }
    res.json({ status: "ok", message: "Payment deleted" });
  } catch (err) {
    console.error("deletePayment error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to delete payment" });
  }
};
