const pool = require("../config/db");

const ALLOWED_TYPES = ["OPD", "IPD", "EMERGENCY"];
const ALLOWED_STATUSES = ["OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

exports.getAllEncounters = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        e.encounter_id,
        e.patient_id,
        CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
        e.doctor_id,
        CONCAT(s.first_name, ' ', s.last_name) AS doctor_name,
        e.department_id,
        e.encounter_type,
        e.encounter_status,
        e.chief_complaint,
        e.started_at,
        e.ended_at
      FROM encounters e
      JOIN patients p ON e.patient_id = p.patient_id
      LEFT JOIN doctors d ON e.doctor_id = d.doctor_id
      LEFT JOIN staff s ON d.staff_id = s.staff_id
      ORDER BY e.started_at DESC, e.encounter_id DESC
    `);
    res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("getAllEncounters error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch encounters" });
  }
};

exports.getEncounterById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        e.encounter_id,
        e.patient_id,
        CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
        e.doctor_id,
        CONCAT(s.first_name, ' ', s.last_name) AS doctor_name,
        e.department_id,
        e.encounter_type,
        e.encounter_status,
        e.chief_complaint,
        e.started_at,
        e.ended_at
      FROM encounters e
      JOIN patients p ON e.patient_id = p.patient_id
      LEFT JOIN doctors d ON e.doctor_id = d.doctor_id
      LEFT JOIN staff s ON d.staff_id = s.staff_id
      WHERE e.encounter_id = ?
      `,
      [req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "Encounter not found" });
    }
    res.json({ status: "ok", data: rows[0] });
  } catch (err) {
    console.error("getEncounterById error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch encounter" });
  }
};

exports.createEncounter = async (req, res) => {
  try {
    const {
      patient_id,
      doctor_id = null,
      department_id,
      encounter_type,
      encounter_status = "OPEN",
      chief_complaint = null
    } = req.body;

    if (!patient_id || !department_id || !encounter_type) {
      return res.status(400).json({
        status: "error",
        message: "patient_id, department_id, and encounter_type are required"
      });
    }

    if (!ALLOWED_TYPES.includes(encounter_type)) {
      return res.status(400).json({ status: "error", message: "Invalid encounter_type" });
    }

    if (!ALLOWED_STATUSES.includes(encounter_status)) {
      return res.status(400).json({ status: "error", message: "Invalid encounter_status" });
    }

    const [result] = await pool.query(
      `
      INSERT INTO encounters
        (patient_id, doctor_id, department_id, encounter_type, encounter_status, chief_complaint)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [patient_id, doctor_id, department_id, encounter_type, encounter_status, chief_complaint]
    );

    res.status(201).json({
      status: "ok",
      encounter_id: result.insertId,
      message: "Encounter created"
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ status: "error", message: "Invalid patient_id, doctor_id, or department_id" });
    }
    console.error("createEncounter error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to create encounter" });
  }
};

exports.updateEncounter = async (req, res) => {
  try {
    const { doctor_id, encounter_type, encounter_status, chief_complaint, ended_at } = req.body;

    if (encounter_type && !ALLOWED_TYPES.includes(encounter_type)) {
      return res.status(400).json({ status: "error", message: "Invalid encounter_type" });
    }
    if (encounter_status && !ALLOWED_STATUSES.includes(encounter_status)) {
      return res.status(400).json({ status: "error", message: "Invalid encounter_status" });
    }

    const shouldSetEndedAt =
      ended_at !== undefined
        ? ended_at
        : encounter_status === "COMPLETED"
          ? new Date()
          : null;

    const [result] = await pool.query(
      `
      UPDATE encounters
      SET
        doctor_id = COALESCE(?, doctor_id),
        encounter_type = COALESCE(?, encounter_type),
        encounter_status = COALESCE(?, encounter_status),
        chief_complaint = COALESCE(?, chief_complaint),
        ended_at = COALESCE(?, ended_at)
      WHERE encounter_id = ?
      `,
      [
        doctor_id ?? null,
        encounter_type ?? null,
        encounter_status ?? null,
        chief_complaint ?? null,
        shouldSetEndedAt,
        req.params.id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Encounter not found" });
    }
    res.json({ status: "ok", message: "Encounter updated" });
  } catch (err) {
    console.error("updateEncounter error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to update encounter" });
  }
};

exports.deleteEncounter = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM encounters WHERE encounter_id = ?",
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Encounter not found" });
    }
    res.json({ status: "ok", message: "Encounter deleted" });
  } catch (err) {
    console.error("deleteEncounter error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to delete encounter" });
  }
};
