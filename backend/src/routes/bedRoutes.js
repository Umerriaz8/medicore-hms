const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/summary", async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        COUNT(*) AS total_beds,
        SUM(status = 'AVAILABLE') AS available_beds,
        SUM(status = 'OCCUPIED') AS occupied_beds,
        SUM(status = 'MAINTENANCE') AS maintenance_beds,
        SUM(status = 'RESERVED') AS reserved_beds
      FROM beds
    `);
    res.json({ status: "ok", data: rows[0] });
  } catch (err) {
    console.error("Beds summary error:", err.message);
    res.status(500).json({ status: "error", message: "Failed to load bed summary" });
  }
});

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM beds ORDER BY bed_code ASC");
    res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("Beds list error:", err.message);
    res.status(500).json({ status: "error", message: "Failed to load beds" });
  }
});

module.exports = router;
