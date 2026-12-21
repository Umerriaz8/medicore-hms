const express = require("express");
const router = express.Router();
const controller = require("../controllers/departmentController");
const authMiddleware = require("../middleware/authMiddleware");
const db = require("../config/db");

router.use(authMiddleware);

const requireAdmin = (req, res, next) => {
  const role = String(req.user?.role || "").toUpperCase();
  if (role && role !== "ADMIN") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

router.get("/", controller.getAllDepartments);

router.post("/", requireAdmin, async (req, res) => {
  try {
    const code = String(req.body.code || "").trim().toUpperCase();
    const name = String(req.body.name || "").trim();
    const description = req.body.description ? String(req.body.description).trim() : null;

    if (!code || !name) {
      return res.status(400).json({ message: "code and name are required" });
    }

    const [result] = await db.query(
      "INSERT INTO departments (code, name, description) VALUES (?, ?, ?)",
      [code, name, description]
    );

    res.status(201).json({
      department_id: result.insertId,
      code,
      name,
      description,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Department code already exists" });
    }
    res.status(500).json({ message: err.message });
  }
});

router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const code = String(req.body.code || "").trim().toUpperCase();
    const name = String(req.body.name || "").trim();
    const description = req.body.description ? String(req.body.description).trim() : null;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Invalid department id" });
    }
    if (!code || !name) {
      return res.status(400).json({ message: "code and name are required" });
    }

    const [result] = await db.query(
      "UPDATE departments SET code = ?, name = ?, description = ? WHERE department_id = ?",
      [code, name, description, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Department not found" });
    }

    res.json({ department_id: id, code, name, description });
  } catch (err) {
    if (err.code === "ER_BAD_FIELD_ERROR") {
      return res.status(500).json({ message: "Check departments primary key column name" });
    }
    res.status(500).json({ message: err.message });
  }
});


router.delete("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "Invalid department id" });
    const [result] = await db.query("DELETE FROM departments WHERE id = ?", [id]);
    if (!result || result.affectedRows === 0) return res.status(404).json({ message: "Department not found" });
    return res.json({ message: "Department deleted", id });
  } catch (err) {
    if (err && (err.code === "ER_ROW_IS_REFERENCED_2" || err.errno === 1451)) {
      return res.status(409).json({ message: "Cannot delete department while records reference it" });
    }
    console.error("DELETE /api/departments/:id error:", err);
    return res.status(500).json({ message: "Failed to delete department" });
  }
});

module.exports = router;