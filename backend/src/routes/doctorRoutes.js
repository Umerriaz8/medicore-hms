const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
  listDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
} = require("../controllers/doctorController");

router.use(authMiddleware);

router.get("/", roleMiddleware("SUPER_ADMIN", "ADMIN", "DOCTOR", "RECEPTIONIST", "NURSE"), listDoctors);
router.get("/:id", roleMiddleware("SUPER_ADMIN", "ADMIN", "DOCTOR", "RECEPTIONIST", "NURSE"), getDoctorById);
router.post("/", roleMiddleware("SUPER_ADMIN", "ADMIN"), createDoctor);
router.put("/:id", roleMiddleware("SUPER_ADMIN", "ADMIN"), updateDoctor);
router.delete("/:id", roleMiddleware("SUPER_ADMIN", "ADMIN"), deleteDoctor);

module.exports = router;
