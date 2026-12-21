const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
router.use(authMiddleware);
const pool = require("../config/db");

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM admissions ORDER BY admitted_at DESC LIMIT 100"
    );
    res.json({ status: "ok", data: rows });
  } catch (err) {
    const code = err?.code || err?.cause?.code;
    const errno = err?.errno || err?.cause?.errno;
    if (code === "ER_NO_REFERENCED_ROW_2" || errno === 1452) {
      try { if (typeof conn !== "undefined") { await conn.rollback(); conn.release(); } } catch (_) {}
      const msg = String(err?.sqlMessage || err?.cause?.sqlMessage || err?.message || "");
      if (msg.includes("doctor_id") || msg.includes("admissions_ibfk_2")) {
        return res.status(400).json({ status: "error", message: "Doctor ID not found. Leave it blank or enter a valid doctor ID." });
      }
      if (msg.includes("patient_id")) {
        return res.status(400).json({ status: "error", message: "Patient ID not found." });
      }
      return res.status(400).json({ status: "error", message: "Invalid reference ID provided." });
    }
    console.error("Admissions list error:", err.message);
    res.status(500).json({ status: "error", message: "Failed to load admissions" });
  }
});

router.post("/", async (req, res) => {
  const { patient_id, doctor_id, bed_id, admission_reason, notes, created_by } = req.body || {};
  if (!patient_id || !bed_id) {
    return res.status(400).json({
      status: "error",
      message: "patient_id and bed_id are required"
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const rawDoctorId = req.body?.doctor_id ?? req.body?.doctorId ?? null;
    const normalizedDoctorId =
      rawDoctorId === null || rawDoctorId === "" || rawDoctorId === undefined
        ? null
        : Number(rawDoctorId);

    if (normalizedDoctorId !== null && (!Number.isInteger(normalizedDoctorId) || normalizedDoctorId <= 0)) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ status: "error", message: "Doctor ID must be a valid positive number or left blank." });
    }

    if (normalizedDoctorId !== null) {
      const [docRows] = await conn.query("SELECT doctor_id FROM doctors WHERE doctor_id = ?", [normalizedDoctorId]);
      if (!docRows.length) {
        await conn.rollback();
        conn.release();
        return res.status(400).json({ status: "error", message: "Doctor ID not found. Leave it blank or enter a valid doctor ID." });
      }
    }

    const [beds] = await conn.query(
      "SELECT bed_id, status FROM beds WHERE bed_id = ? FOR UPDATE",
      [bed_id]
    );
    if (!beds.length) {
      await conn.rollback();
      return res.status(404).json({ status: "error", message: "Bed not found" });
    }
    if (beds[0].status !== "AVAILABLE") {
      await conn.rollback();
      return res.status(409).json({ status: "error", message: "Bed is not available" });
    }

    const [result] = await conn.query(
      `INSERT INTO admissions (patient_id, doctor_id, bed_id, status, notes)
       VALUES (?, ?, ?, 'ADMITTED', ?)`,
      [patient_id, doctor_id || null, bed_id, notes || admission_reason || null]
    );

    await conn.query(
      "UPDATE beds SET status = 'OCCUPIED' WHERE bed_id = ?",
      [bed_id]
    );

    await conn.commit();
    res.status(201).json({
      status: "ok",
      data: { admission_id: result.insertId, patient_id, doctor_id, bed_id, status: "ADMITTED" }
    });
  } catch (err) {
    const code = err?.code || err?.cause?.code;
    const errno = err?.errno || err?.cause?.errno;
    if (code === "ER_NO_REFERENCED_ROW_2" || errno === 1452) {
      try { if (typeof conn !== "undefined") { await conn.rollback(); conn.release(); } } catch (_) {}
      const msg = String(err?.sqlMessage || err?.cause?.sqlMessage || err?.message || "");
      if (msg.includes("doctor_id") || msg.includes("admissions_ibfk_2")) {
        return res.status(400).json({ status: "error", message: "Doctor ID not found. Leave it blank or enter a valid doctor ID." });
      }
      if (msg.includes("patient_id")) {
        return res.status(400).json({ status: "error", message: "Patient ID not found." });
      }
      return res.status(400).json({ status: "error", message: "Invalid reference ID provided." });
    }
    await conn.rollback();
    console.error("Admit error:", err.message);
    res.status(500).json({ status: "error", message: err.message });
  } finally {
    conn.release();
  }
});

router.patch("/:id/discharge", async (req, res) => {
  const admissionId = Number(req.params.id);
  const forceDischarge = String(req.query.force || "").toLowerCase() === "true";
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT admission_id, bed_id, status FROM admissions WHERE admission_id = ? FOR UPDATE",
      [admissionId]
    );
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ status: "error", message: "Admission not found" });
    }

    const admission = rows[0];

    const [invoices] = await conn.query(
      `SELECT invoice_id, invoice_number, total_amount, paid_amount, status
       FROM invoices
       WHERE admission_id = ?`,
      [admissionId]
    );

    const openInvoices = invoices.filter(
      (inv) => !["PAID", "VOID"].includes(inv.status)
    );

    if (openInvoices.length && !forceDischarge) {
      await conn.rollback();
      return res.status(409).json({
        status: "error",
        message: "Open invoices exist for this admission. Settle or pass ?force=true to discharge.",
        data: { open_invoices: openInvoices }
      });
    }

    await conn.query(
      "UPDATE admissions SET status = 'DISCHARGED', discharged_at = NOW() WHERE admission_id = ?",
      [admissionId]
    );
    await conn.query(
      "UPDATE beds SET status = 'AVAILABLE' WHERE bed_id = ?",
      [admission.bed_id]
    );

    await conn.commit();
    res.json({
      status: "ok",
      data: {
        admission_id: admissionId,
        status: "DISCHARGED",
        invoices_count: invoices.length,
        open_invoices_count: openInvoices.length
      }
    });
  } catch (err) {
    const code = err?.code || err?.cause?.code;
    const errno = err?.errno || err?.cause?.errno;
    if (code === "ER_NO_REFERENCED_ROW_2" || errno === 1452) {
      try { if (typeof conn !== "undefined") { await conn.rollback(); conn.release(); } } catch (_) {}
      const msg = String(err?.sqlMessage || err?.cause?.sqlMessage || err?.message || "");
      if (msg.includes("doctor_id") || msg.includes("admissions_ibfk_2")) {
        return res.status(400).json({ status: "error", message: "Doctor ID not found. Leave it blank or enter a valid doctor ID." });
      }
      if (msg.includes("patient_id")) {
        return res.status(400).json({ status: "error", message: "Patient ID not found." });
      }
      return res.status(400).json({ status: "error", message: "Invalid reference ID provided." });
    }
    await conn.rollback();
    console.error("Discharge error:", err.message);
    res.status(500).json({ status: "error", message: err.message });
  } finally {
    conn.release();
  }
});


router.delete("/:id", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid admission id" });
    }
    await conn.beginTransaction();
    const [rows] = await conn.query(
      "SELECT admission_id, bed_id FROM admissions WHERE admission_id = ? FOR UPDATE",
      [id]
    );
    if (!rows.length) {
      await conn.rollback();
      return res.status(404).json({ message: "Admission not found" });
    }
    const bedId = rows[0].bed_id;
    await conn.query("DELETE FROM admissions WHERE admission_id = ?", [id]);
    if (bedId) {
      await conn.query("UPDATE beds SET status = 'AVAILABLE' WHERE bed_id = ?", [bedId]);
    }
    await conn.commit();
    return res.json({ message: "Admission deleted", admission_id: id });
  } catch (err) {
    const code = err?.code || err?.cause?.code;
    const errno = err?.errno || err?.cause?.errno;
    if (code === "ER_NO_REFERENCED_ROW_2" || errno === 1452) {
      try { if (typeof conn !== "undefined") { await conn.rollback(); conn.release(); } } catch (_) {}
      const msg = String(err?.sqlMessage || err?.cause?.sqlMessage || err?.message || "");
      if (msg.includes("doctor_id") || msg.includes("admissions_ibfk_2")) {
        return res.status(400).json({ status: "error", message: "Doctor ID not found. Leave it blank or enter a valid doctor ID." });
      }
      if (msg.includes("patient_id")) {
        return res.status(400).json({ status: "error", message: "Patient ID not found." });
      }
      return res.status(400).json({ status: "error", message: "Invalid reference ID provided." });
    }
    try { await conn.rollback(); } catch (_) {}
    console.error("DELETE /api/admissions/:id error:", err.message);
    return res.status(500).json({ message: "Failed to delete admission" });
  } finally {
    conn.release();
  }
});
module.exports = router;

