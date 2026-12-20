const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const { getAllRoles, createRole } = require("../controllers/roleController");

router.use(authMiddleware, roleMiddleware("SUPER_ADMIN", "ADMIN"));

router.get("/", getAllRoles);
router.post("/", createRole);

module.exports = router;
