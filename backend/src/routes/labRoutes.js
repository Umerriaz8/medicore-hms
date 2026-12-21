const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const db = require("../config/db");

router.use(authMiddleware);

async function safeQuery(sql, params, res) {
  try {
    const [rows] = await db.query(sql, params);
    return res.json(rows);
  } catch (err) {
    if (err.code === "ER_NO_SUCH_TABLE") {
      return res.json([]);
    }
    return res.status(500).json({ message: err.message });
  }
}

router.get("/tests", (req, res) =>
  safeQuery("SELECT * FROM lab_tests LIMIT 100", [], res)
);

router.get("/orders", (req, res) =>
  safeQuery("SELECT * FROM lab_orders LIMIT 50", [], res)
);

router.post("/orders", async (req, res) => {
  const { patient_name, doctor_name, test_name, priority = "Routine", notes = "" } = req.body || {};
  if (!patient_name || !test_name) {
    return res.status(400).json({ message: "patient_name and test_name are required" });
  }
  try {
    const [result] = await db.query(
      "INSERT INTO lab_orders (patient_name, doctor_name, test_name, priority, status, notes) VALUES (?, ?, ?, ?, 'Pending', ?)",
      [patient_name, doctor_name || null, test_name, priority, notes]
    );
    return res.status(201).json({
      id: result.insertId,
      patient_name,
      doctor_name,
      test_name,
      priority,
      status: "Pending",
      notes,
    });
  } catch (err) {
    if (err.code === "ER_NO_SUCH_TABLE") {
      return res.status(503).json({
        message: "lab_orders table does not exist in this database yet.",
        tableMissing: true,
      });
    }
    return res.status(500).json({ message: err.message });
  }
});

router.patch("/orders/:id/status", async (req, res) => {
  const { status, result_summary = "" } = req.body || {};
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid lab order id" });
    }
    const [result] = await db.query(
      "UPDATE lab_orders SET status = ? WHERE lab_order_id = ?",
      [status || "Completed", id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lab order not found" });
    }
    return res.json({ id: Number(req.params.id), status: status || "Completed", result_summary });
  } catch (err) {
    if (err.code === "ER_NO_SUCH_TABLE") {
      return res.status(503).json({ message: "lab_orders table does not exist yet.", tableMissing: true });
    }
    return res.status(500).json({ message: err.message });
  }
});


const VALID_PRIORITIES = new Set(["ROUTINE", "URGENT", "STAT"]);
const VALID_STATUSES = new Set([
  "ORDERED",
  "SAMPLE_COLLECTED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

router.put("/orders/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid lab order id" });
    }

    const priority = req.body.priority ? String(req.body.priority).toUpperCase() : null;
    const status = req.body.status ? String(req.body.status).toUpperCase() : null;

    if (priority && !VALID_PRIORITIES.has(priority)) {
      return res.status(400).json({ message: "Invalid priority value" });
    }
    if (status && !VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const [result] = await db.query(
      `UPDATE lab_orders
       SET priority = COALESCE(?, priority),
           status = COALESCE(?, status)
       WHERE lab_order_id = ?`,
      [priority, status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lab order not found" });
    }

    const [rows] = await db.query(
      "SELECT * FROM lab_orders WHERE lab_order_id = ?",
      [id]
    );
    return res.json(rows[0]);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete("/orders/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid lab order id" });
    }

    const [result] = await db.query(
      "DELETE FROM lab_orders WHERE lab_order_id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lab order not found" });
    }

    return res.json({ deleted: true, lab_order_id: id });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;


