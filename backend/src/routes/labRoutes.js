const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const db = require("../config/db");

router.use(authMiddleware);

async function safeQuery(sql, res) {
  try {
    const [rows] = await db.query(sql);
    return res.json(rows);
  } catch (err) {
    if (err.code === "ER_NO_SUCH_TABLE") {
      return res.json([]);
    }
    return res.status(500).json({ message: err.message });
  }
}

router.get("/tests", (req, res) =>
  safeQuery("SELECT * FROM lab_tests LIMIT 100", res)
);

router.get("/orders", (req, res) =>
  safeQuery("SELECT * FROM lab_orders LIMIT 50", res)
);

module.exports = router;