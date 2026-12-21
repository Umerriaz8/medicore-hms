const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const db = require("../config/db");

router.use(authMiddleware);

router.get("/tests", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM lab_tests ORDER BY test_name ASC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/orders", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM lab_orders ORDER BY created_at DESC LIMIT 50");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;