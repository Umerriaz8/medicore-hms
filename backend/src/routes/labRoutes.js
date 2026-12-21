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
      "UPDATE lab_orders SET status = ? WHERE id = ?",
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

    const [existingRows] = await db.query(
      "SELECT * FROM lab_orders WHERE id = ?",
      [id]
    );
    if (!existingRows.length) {
      return res.status(404).json({ message: "Lab order not found" });
    }
    const current = existingRows[0];

    const body = req.body || {};
    const rawPriority = body.priority !== undefined ? String(body.priority).toUpperCase() : null;
    const rawStatus = body.status !== undefined ? String(body.status).toUpperCase() : null;

    if (rawPriority && !VALID_PRIORITIES.has(rawPriority)) {
      return res.status(400).json({ message: "Invalid priority value" });
    }
    if (rawStatus && !VALID_STATUSES.has(rawStatus)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const priorityMap = { ROUTINE: "Routine", URGENT: "Urgent", STAT: "STAT" };
    const statusMap = {
      ORDERED: "Pending",
      SAMPLE_COLLECTED: "In Progress",
      IN_PROGRESS: "In Progress",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled",
    };

    const patient_name = body.patient_name ?? current.patient_name;
    const doctor_name = body.doctor_name !== undefined ? body.doctor_name : current.doctor_name;
    const test_name = body.test_name ?? current.test_name;
    const priority = rawPriority ? priorityMap[rawPriority] : current.priority;
    const status = rawStatus ? (statusMap[rawStatus] || body.status) : current.status;
    const notes = body.notes !== undefined ? body.notes : current.notes;
    const result_summary =
      body.result_summary !== undefined ? body.result_summary : current.result_summary;

    await db.query(
      `UPDATE lab_orders
       SET patient_name = ?, doctor_name = ?, test_name = ?, priority = ?, status = ?, notes = ?, result_summary = ?
       WHERE id = ?`,
      [patient_name, doctor_name, test_name, priority, status, notes, result_summary, id]
    );

    const [updatedRows] = await db.query(
      "SELECT * FROM lab_orders WHERE id = ?",
      [id]
    );
    return res.json(updatedRows[0]);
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
      "DELETE FROM lab_orders WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Lab order not found" });
    }

    return res.json({ deleted: true, id: id });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;




