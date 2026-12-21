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
      id: result.insertId,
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
    const { id } = req.params;
    const code = String(req.body.code || "").trim().toUpperCase();
    const name = String(req.body.name || "").trim();
    const description = req.body.description ? String(req.body.description).trim() : null;

    if (!code || !name) {
      return res.status(400).json({ message: "code and name are required" });
    }

    const [result] = await db.query(
      "UPDATE departments SET code = ?, name = ?, description = ? WHERE id = ?",
      [code, name, description, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Department not found" });
    }

    res.json({ id: Number(id), code, name, description });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;