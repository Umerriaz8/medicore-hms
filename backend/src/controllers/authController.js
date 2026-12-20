const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ status: "error", message: "Email and password are required" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT u.user_id, u.username, u.email, u.password_hash, u.status,
              GROUP_CONCAT(r.role_name ORDER BY r.role_id) AS roles_csv
       FROM users u
       LEFT JOIN user_roles ur ON u.user_id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.role_id
       WHERE u.email = ?
       GROUP BY u.user_id, u.username, u.email, u.password_hash, u.status
       LIMIT 1`,
      [String(email).trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return res.status(401).json({ status: "error", message: "Invalid credentials" });
    }

    const user = rows[0];
    if (user.status !== "ACTIVE") {
      return res.status(403).json({
        status: "error",
        message: `Account is ${String(user.status).toLowerCase()}`,
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ status: "error", message: "Invalid credentials" });
    }

    await pool.query("UPDATE users SET last_login_at = NOW() WHERE user_id = ?", [user.user_id]);

    const roles = user.roles_csv ? user.roles_csv.split(",") : ["USER"];
    const primaryRole = roles[0];

    const token = jwt.sign(
      { userId: user.user_id, role: primaryRole, roles },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      status: "ok",
      token,
      user: {
        userId: user.user_id,
        username: user.username,
        email: user.email,
        role: primaryRole,
        roles,
      },
    });
  } catch (err) {
    console.error("Login error:", err.code, err.sqlMessage || err.message);
    return res.status(500).json({ status: "error", message: "Internal server error" });
  }
};

const me = async (req, res) => {
  return res.json({ status: "ok", user: req.user });
};

module.exports = { login, me };