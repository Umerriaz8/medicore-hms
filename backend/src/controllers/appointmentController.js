const pool = require("../config/db");

const ALLOWED_STATUSES = [
  "BOOKED",
  "CHECKED_IN",
  "IN_CONSULTATION",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW"
];

function addMinutesToTime(timeStr, minsToAdd = 30) {
  const parts = String(timeStr).split(":");
  const h = Number(parts[0] || 0);
  const m = Number(parts[1] || 0);
  const s = Number(parts[2] || 0);
  const total = ((h * 60 + m + minsToAdd) % (24 * 60) + (24 * 60)) % (24 * 60);
  const hh = String(Math.floor(total / 60)).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

exports.getAllAppointments = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        a.appointment_id,
        a.appointment_code,
        a.patient_id,
        CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
        a.doctor_id,
        d.specialization,
        CONCAT(s.first_name, ' ', s.last_name) AS doctor_name,
        a.department_id,
        a.appointment_date,
        a.start_time,
        a.end_time,
        a.status,
        a.reason
      FROM appointments a
      JOIN patients p ON a.patient_id = p.patient_id
      JOIN doctors d ON a.doctor_id = d.doctor_id
      JOIN staff s ON d.staff_id = s.staff_id
      ORDER BY a.appointment_date DESC, a.start_time DESC, a.appointment_id DESC
    `);
    res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("getAllAppointments error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch appointments" });
  }
};

exports.getAppointmentById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        a.appointment_id,
        a.appointment_code,
        a.patient_id,
        CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
        a.doctor_id,
        d.specialization,
        CONCAT(s.first_name, ' ', s.last_name) AS doctor_name,
        a.department_id,
        a.appointment_date,
        a.start_time,
        a.end_time,
        a.status,
        a.reason
      FROM appointments a
      JOIN patients p ON a.patient_id = p.patient_id
      JOIN doctors d ON a.doctor_id = d.doctor_id
      JOIN staff s ON d.staff_id = s.staff_id
      WHERE a.appointment_id = ?
      `,
      [req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ status: "error", message: "Appointment not found" });
    }
    res.json({ status: "ok", data: rows[0] });
  } catch (err) {
    console.error("getAppointmentById error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch appointment" });
  }
};

exports.createAppointment = async (req, res) => {
  try {
    const {
      appointment_code,
      patient_id,
      doctor_id,
      department_id,
      appointment_date,
      start_time,
      end_time,
      reason = null,
      status = "BOOKED"
    } = req.body;

    if (!patient_id || !doctor_id || !department_id || !appointment_date || !start_time) {
      return res.status(400).json({
        status: "error",
        message: "patient_id, doctor_id, department_id, appointment_date, and start_time are required"
      });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ status: "error", message: "Invalid appointment status" });
    }

    const code = appointment_code || `APT-${Date.now()}`;
    const computedEndTime = end_time || addMinutesToTime(start_time, 30);

    const [conflict] = await pool.query(
      `
      SELECT appointment_id FROM appointments
      WHERE doctor_id = ? AND appointment_date = ? AND start_time = ?
        AND status IN ('BOOKED', 'CHECKED_IN', 'IN_CONSULTATION')
      `,
      [doctor_id, appointment_date, start_time]
    );
    if (conflict.length) {
      return res.status(409).json({
        status: "error",
        message: "Doctor already has an active appointment at this slot"
      });
    }

    const [result] = await pool.query(
      `
      INSERT INTO appointments
        (appointment_code, patient_id, doctor_id, department_id, appointment_date, start_time, end_time, status, reason)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [code, patient_id, doctor_id, department_id, appointment_date, start_time, computedEndTime, status, reason]
    );

    res.status(201).json({
      status: "ok",
      appointment_id: result.insertId,
      appointment_code: code,
      end_time: computedEndTime,
      message: "Appointment created"
    });
  } catch (err) {
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ status: "error", message: "Invalid patient_id, doctor_id, or department_id" });
    }
    console.error("createAppointment error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to create appointment" });
  }
};

exports.updateAppointment = async (req, res) => {
  try {
    const { appointment_date, start_time, end_time, status, reason } = req.body;
    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ status: "error", message: "Invalid appointment status" });
    }

    const [result] = await pool.query(
      `
      UPDATE appointments
      SET
        appointment_date = COALESCE(?, appointment_date),
        start_time = COALESCE(?, start_time),
        end_time = COALESCE(?, end_time),
        status = COALESCE(?, status),
        reason = COALESCE(?, reason)
      WHERE appointment_id = ?
      `,
      [appointment_date ?? null, start_time ?? null, end_time ?? null, status ?? null, reason ?? null, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Appointment not found" });
    }
    res.json({ status: "ok", message: "Appointment updated" });
  } catch (err) {
    console.error("updateAppointment error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to update appointment" });
  }
};

exports.deleteAppointment = async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM appointments WHERE appointment_id = ?",
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Appointment not found" });
    }
    res.json({ status: "ok", message: "Appointment deleted" });
  } catch (err) {
    console.error("deleteAppointment error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to delete appointment" });
  }
};
