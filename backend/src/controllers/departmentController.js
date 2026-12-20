const pool = require("../config/db");

exports.getAllDepartments = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT department_id, code, name, description FROM departments ORDER BY name ASC"
    );
    res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("getAllDepartments error:", err);
    res.status(500).json({ status: "error", message: err.sqlMessage || err.message || "Failed to fetch departments" });
  }
};
