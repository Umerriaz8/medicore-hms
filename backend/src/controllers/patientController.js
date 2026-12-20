const pool = require("../config/db");

const ALLOWED_GENDERS = ["MALE", "FEMALE", "OTHER"];
const ALLOWED_BLOOD_GROUPS = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "UNKNOWN",
];
const ALLOWED_MARITAL_STATUS = [
  "SINGLE", "MARRIED", "DIVORCED", "WIDOWED", "UNKNOWN",
];

const listPatients = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const offset = (page - 1) * limit;
    const search = (req.query.search || "").trim();

    let whereSql = "";
    const params = [];

    if (search) {
      whereSql =
        "WHERE mrn LIKE ? OR first_name LIKE ? OR last_name LIKE ? OR phone LIKE ? OR email LIKE ?";
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM patients ${whereSql}`,
      params
    );

    const [rows] = await pool.query(
      `SELECT patient_id, mrn, first_name, last_name, gender, date_of_birth,
              blood_group, marital_status, phone, email
       FROM patients
       ${whereSql}
       ORDER BY patient_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.json({
      status: "ok",
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      data: rows,
    });
  } catch (err) {
    console.error("listPatients error:", err);
    return res.status(500).json({ status: "error", message: "Failed to fetch patients" });
  }
};

const getPatientById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid patient id" });
    }

    const [rows] = await pool.query(
      `SELECT patient_id, mrn, first_name, last_name, gender, date_of_birth,
              blood_group, marital_status, phone, email
       FROM patients
       WHERE patient_id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: "error", message: "Patient not found" });
    }

    return res.json({ status: "ok", data: rows[0] });
  } catch (err) {
    console.error("getPatientById error:", err);
    return res.status(500).json({ status: "error", message: "Failed to fetch patient" });
  }
};

const createPatient = async (req, res) => {
  try {
    const {
      mrn, first_name, last_name, gender, date_of_birth,
      blood_group = "UNKNOWN", marital_status = "UNKNOWN", phone, email = null,
    } = req.body;
    const finalMrn = (mrn && String(mrn).trim()) ? String(mrn).trim() : `MRN-${Date.now()}`;

    if (!finalMrn || !first_name || !last_name || !gender || !date_of_birth || !phone) {
      return res.status(400).json({
        status: "error",
        message: "mrn, first_name, last_name, gender, date_of_birth, and phone are required",
      });
    }

    if (!ALLOWED_GENDERS.includes(gender)) {
      return res.status(400).json({ status: "error", message: "Invalid gender value" });
    }
    if (!ALLOWED_BLOOD_GROUPS.includes(blood_group)) {
      return res.status(400).json({ status: "error", message: "Invalid blood_group value" });
    }
    if (!ALLOWED_MARITAL_STATUS.includes(marital_status)) {
      return res.status(400).json({ status: "error", message: "Invalid marital_status value" });
    }

    const [result] = await pool.query(
      `INSERT INTO patients
        (mrn, first_name, last_name, gender, date_of_birth, blood_group, marital_status, phone, email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        finalMrn, first_name.trim(), last_name.trim(), gender,
        date_of_birth, blood_group, marital_status, phone.trim(),
        email ? email.trim() : null,
      ]
    );

    return res.status(201).json({
      status: "ok",
      patient_id: result.insertId,
      mrn: finalMrn,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ status: "error", message: "MRN already exists" });
    }
    console.error("createPatient error:", err);
    return res.status(500).json({ status: "error", message: "Failed to create patient" });
  }
};

const updatePatient = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid patient id" });
    }

    const {
      first_name, last_name, gender, date_of_birth,
      blood_group, marital_status, phone, email,
    } = req.body;

    if (gender && !ALLOWED_GENDERS.includes(gender)) {
      return res.status(400).json({ status: "error", message: "Invalid gender value" });
    }
    if (blood_group && !ALLOWED_BLOOD_GROUPS.includes(blood_group)) {
      return res.status(400).json({ status: "error", message: "Invalid blood_group value" });
    }
    if (marital_status && !ALLOWED_MARITAL_STATUS.includes(marital_status)) {
      return res.status(400).json({ status: "error", message: "Invalid marital_status value" });
    }

    const [result] = await pool.query(
      `UPDATE patients
       SET first_name = COALESCE(?, first_name),
           last_name = COALESCE(?, last_name),
           gender = COALESCE(?, gender),
           date_of_birth = COALESCE(?, date_of_birth),
           blood_group = COALESCE(?, blood_group),
           marital_status = COALESCE(?, marital_status),
           phone = COALESCE(?, phone),
           email = COALESCE(?, email)
       WHERE patient_id = ?`,
      [
        first_name ?? null, last_name ?? null, gender ?? null,
        date_of_birth ?? null, blood_group ?? null, marital_status ?? null,
        phone ?? null, email ?? null, id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Patient not found" });
    }

    return res.json({ status: "ok", message: "Patient updated" });
  } catch (err) {
    console.error("updatePatient error:", err);
    return res.status(500).json({ status: "error", message: "Failed to update patient" });
  }
};

const deletePatient = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid patient id" });
    }

    const [[refs]] = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM appointments WHERE patient_id = ?) AS appointments,
         (SELECT COUNT(*) FROM encounters WHERE patient_id = ?) AS encounters,
         (SELECT COUNT(*) FROM admissions WHERE patient_id = ?) AS admissions,
         (SELECT COUNT(*) FROM invoices WHERE patient_id = ?) AS invoices,
         (SELECT COUNT(*) FROM patient_allergies WHERE patient_id = ?) AS patient_allergies,
         (SELECT COUNT(*) FROM patient_contacts WHERE patient_id = ?) AS patient_contacts,
         (SELECT COUNT(*) FROM patient_documents WHERE patient_id = ?) AS patient_documents,
         (SELECT COUNT(*) FROM patient_identifiers WHERE patient_id = ?) AS patient_identifiers,
         (SELECT COUNT(*) FROM patient_insurance_policies WHERE patient_id = ?) AS patient_insurance_policies,
         (SELECT COUNT(*) FROM surgeries WHERE patient_id = ?) AS surgeries`,
      [id, id, id, id, id, id, id, id, id, id]
    );

    const totalRefs = Object.values(refs).reduce((a, b) => a + Number(b || 0), 0);
    if (totalRefs > 0) {
      return res.status(409).json({
        status: "error",
        message: "Cannot delete patient with existing medical/billing records",
        references: refs,
      });
    }

    const [result] = await pool.query("DELETE FROM patients WHERE patient_id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Patient not found" });
    }

    return res.json({ status: "ok", message: "Patient deleted" });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        status: "error",
        message: "Cannot delete patient with existing medical/billing records",
      });
    }
    console.error("deletePatient error:", err);
    return res.status(500).json({ status: "error", message: "Failed to delete patient" });
  }
}

module.exports = {
  listPatients, getPatientById, createPatient, updatePatient, deletePatient,
};
