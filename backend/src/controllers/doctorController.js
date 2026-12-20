const pool = require("../config/db");
async function resolveStaffId(pool, staffId, reqBody = {}) {
  const body = reqBody || {};
  if (staffId && body.department_id) {
    await pool.query("UPDATE staff SET department_id = ? WHERE staff_id = ?", [Number(body.department_id), staffId]);
  }
  const rawName = String(body.full_name || body.doctor_name || "").trim();
  const parts = rawName ? rawName.split(/s+/) : [];
  const nextFirst = String(body.first_name || parts[0] || "").trim();
  const nextLast = String(body.last_name || parts.slice(1).join(" ") || "").trim();
  const nextDept = body.department_id ? Number(body.department_id) : null;

  const syncStaff = async (id) => {
    if (!id) return id;
    const sets = [];
    const vals = [];
    if (nextFirst) { sets.push("first_name = ?"); vals.push(nextFirst); }
    if (nextLast) { sets.push("last_name = ?"); vals.push(nextLast); }
    if (nextDept) { sets.push("department_id = ?"); vals.push(nextDept); }
    if (sets.length) {
      vals.push(id);
      await pool.query("UPDATE staff SET " + sets.join(", ") + " WHERE staff_id = ?", vals);
    }
    return id;
  };

  const explicit = Number(staffId) || 0;
  if (explicit) return await syncStaff(explicit);
  const [freeRows] = await pool.query(
    "SELECT s.staff_id FROM staff s LEFT JOIN doctors d ON d.staff_id = s.staff_id WHERE d.staff_id IS NULL ORDER BY s.staff_id ASC LIMIT 1"
  );
  if (freeRows && freeRows[0]) return await syncStaff(freeRows[0].staff_id);
  const tag = String(Date.now()).slice(-6) + String(Math.floor(Math.random() * 90 + 10));
  const today = new Date().toISOString().slice(0, 10);
  const firstName = (body.first_name ? String(body.first_name).trim() : "") || "Doctor";
  const lastName = (body.last_name ? String(body.last_name).trim() : "") || ("Staff-" + tag);
  const [res] = await pool.query(
    "INSERT INTO staff (employee_code, first_name, last_name, gender, phone, email, designation, department_id, joining_date, employment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ["EMP-" + tag, firstName, lastName, "OTHER", "0300" + tag, "doc_" + tag + "@hms.local", "Medical Officer", body.department_id ? Number(body.department_id) : null, today, "ACTIVE"]
  );
  return res.insertId;
}


const listDoctors = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const offset = (page - 1) * limit;
    const search = (req.query.search || "").trim();

    let whereSql = "";
    const params = [];

    if (search) {
      whereSql = "WHERE license_number LIKE ? OR specialization LIKE ? OR qualification LIKE ?";
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM doctors ${whereSql}`, params);

    const [rows] = await pool.query(`
  SELECT
    d.doctor_id,
    d.staff_id,
    d.license_number,
    d.specialization,
    d.qualification,
    d.consultation_fee,
    s.first_name, s.last_name, CONCAT_WS(' ', s.first_name, s.last_name) AS full_name, CONCAT_WS(' ', s.first_name, s.last_name) AS doctor_name,
    dept.name AS department_name
  FROM doctors d
  LEFT JOIN staff s ON d.staff_id = s.staff_id
  LEFT JOIN departments dept ON s.department_id = dept.department_id
  ORDER BY d.doctor_id DESC
`);

    return res.json({
      status: "ok",
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      data: rows,
    });
  } catch (err) {
    console.error("listDoctors error:", err);
    return res.status(500).json({ status: "error", message: "Failed to fetch doctors" });
  }
};

const getDoctorById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid doctor id" });
    }

    const [rows] = await pool.query(
      `SELECT doctor_id, staff_id, license_number, specialization, qualification, consultation_fee
       FROM doctors WHERE doctor_id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ status: "error", message: "Doctor not found" });
    }

    return res.json({ status: "ok", data: rows[0] });
  } catch (err) {
    console.error("getDoctorById error:", err);
    return res.status(500).json({ status: "error", message: "Failed to fetch doctor" });
  }
};

const createDoctor = async (req, res) => {
  try {
    const { staff_id, license_number, specialization, qualification, consultation_fee = 0.0 } = req.body;
        const finalStaffId = await resolveStaffId(pool, staff_id, req.body);
        const finalLicense = (license_number && String(license_number).trim())
          ? String(license_number).trim()
          : "LIC-" + Date.now() + "-" + Math.floor(Math.random() * 100000);
        const finalQual = (qualification && String(qualification).trim())
          ? String(qualification).trim()
          : "MBBS";

    if (!finalStaffId || !finalLicense || !specialization || !finalQual) {
      return res.status(400).json({
        status: "error",
        message: "staff_id, license_number, specialization, and qualification are required",
      });
    }

    const fee = Number(consultation_fee);
    if (Number.isNaN(fee) || fee < 0) {
      return res.status(400).json({ status: "error", message: "Invalid consultation_fee" });
    }

    const [result] = await pool.query(
      `INSERT INTO doctors (staff_id, license_number, specialization, qualification, consultation_fee)
       VALUES (?, ?, ?, ?, ?)`,
      [finalStaffId, finalLicense, String(specialization || '').trim(), finalQual, fee]
    );

    return res.status(201).json({
      status: "ok",
      doctor_id: result.insertId,
      license_number: String(license_number || '').trim(),
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ status: "error", message: "staff_id or license_number already exists" });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ status: "error", message: "Referenced staff_id does not exist" });
    }
    console.error("createDoctor error:", err);
    return res.status(500).json({ status: "error", message: "Failed to create doctor" });
  }
};

const updateDoctor = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid doctor id" });
    }

    const { license_number, specialization, qualification, consultation_fee } = req.body;
    let fee = null;
    if (consultation_fee !== undefined && consultation_fee !== null) {
      fee = Number(consultation_fee);
      if (Number.isNaN(fee) || fee < 0) {
        return res.status(400).json({ status: "error", message: "Invalid consultation_fee" });
      }
    }

    const [result] = await pool.query(
      `UPDATE doctors
       SET license_number = COALESCE(?, license_number),
           specialization = COALESCE(?, specialization),
           qualification = COALESCE(?, qualification),
           consultation_fee = COALESCE(?, consultation_fee)
       WHERE doctor_id = ?`,
      [
        license_number ? String(license_number || '').trim() : null,
        specialization ? String(specialization || '').trim() : null,
        qualification ? String(qualification || '').trim() : null,
        fee,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Doctor not found" });
    }

    return res.json({ status: "ok", message: "Doctor updated" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ status: "error", message: "license_number already exists" });
    }
    console.error("updateDoctor error:", err);
    return res.status(500).json({ status: "error", message: "Failed to update doctor" });
  }
};

const deleteDoctor = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ status: "error", message: "Invalid doctor id" });
    }

    const [result] = await pool.query("DELETE FROM doctors WHERE doctor_id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: "error", message: "Doctor not found" });
    }

    return res.json({ status: "ok", message: "Doctor deleted" });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({ status: "error", message: "Cannot delete doctor with existing records" });
    }
    console.error("deleteDoctor error:", err);
    return res.status(500).json({ status: "error", message: "Failed to delete doctor" });
  }
};

module.exports = { listDoctors, getDoctorById, createDoctor, updateDoctor, deleteDoctor };
