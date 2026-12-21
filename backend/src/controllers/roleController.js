const pool = require("../config/db");

const getAllRoles = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT role_id, role_name FROM roles ORDER BY role_id ASC"
    );
    return res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("getAllRoles error:", err);
    return res.status(500).json({ status: "error", message: "Failed to fetch roles" });
  }
};

const createRole = async (req, res) => {
  try {
    const rawName = req.body?.role_name ?? req.body?.name;
    const roleName = typeof rawName === "string" ? rawName.trim().toUpperCase() : "";

    if (!roleName) {
      return res.status(400).json({ status: "error", message: "role_name is required" });
    }

    const [result] = await pool.query(
      "INSERT INTO roles (role_name) VALUES (?)",
      [roleName]
    );

    return res.status(201).json({
      status: "ok",
      role_id: result.insertId,
      role_name: roleName,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ status: "error", message: "Role already exists" });
    }
    console.error("createRole error:", err);
    return res.status(500).json({ status: "error", message: "Failed to create role" });
  }
};

module.exports = { getAllRoles, createRole };
