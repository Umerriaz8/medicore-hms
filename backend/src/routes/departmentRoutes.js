const express = require("express");
const router = express.Router();
const controller = require("../controllers/departmentController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);
router.get("/", controller.getAllDepartments);

module.exports = router;
