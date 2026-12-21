const express = require("express");
const router = express.Router();
const pool = require("../config/db");

async function ensureSettingsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS system_settings (
      setting_key VARCHAR(80) PRIMARY KEY,
      setting_value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  const defaults = [
    ["hospital_name", "MediCore HMS"],
    ["currency", "PKR"],
    ["bed_rate_default", "2500"],
    ["maintenance_mode", "false"]
  ];
  for (const [k, v] of defaults) {
    await pool.query("INSERT IGNORE INTO system_settings (setting_key, setting_value) VALUES (?, ?)", [k, v]);
  }
}

router.get("/", async (req, res) => {
  try {
    await ensureSettingsTable();
    const [rows] = await pool.query("SELECT setting_key, setting_value, updated_at FROM system_settings ORDER BY setting_key");
    return res.json({ status: "ok", data: rows });
  } catch (err) {
    console.error("GET /api/settings error:", err.message);
    return res.status(500).json({ status: "error", message: "Failed to load settings" });
  }
});

router.put("/", async (req, res) => {
  try {
    await ensureSettingsTable();
    const entries = Object.entries(req.body || {});
    if (!entries.length) return res.status(400).json({ status: "error", message: "No settings provided" });
    for (const [key, value] of entries) {
      await pool.query(
        "INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
        [String(key).slice(0, 80), String(value ?? "")]
      );
    }
    return res.json({ status: "ok", message: "Settings saved" });
  } catch (err) {
    console.error("PUT /api/settings error:", err.message);
    return res.status(500).json({ status: "error", message: "Failed to save settings" });
  }
});

module.exports = router;
