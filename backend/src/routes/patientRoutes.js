const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");
const {
  listPatients, getPatientById, createPatient, updatePatient, deletePatient,
} = require("../controllers/patientController");

router.use(authMiddleware);

router.get("/", roleMiddleware("SUPER_ADMIN", "ADMIN", "DOCTOR", "RECEPTIONIST", "NURSE"), listPatients);
router.get("/:id", roleMiddleware("SUPER_ADMIN", "ADMIN", "DOCTOR", "RECEPTIONIST", "NURSE"), getPatientById);
router.post("/", roleMiddleware("SUPER_ADMIN", "ADMIN", "RECEPTIONIST"), createPatient);
router.put("/:id", roleMiddleware("SUPER_ADMIN", "ADMIN", "RECEPTIONIST"), updatePatient);
router.delete("/:id", roleMiddleware("SUPER_ADMIN", "ADMIN"), deletePatient);

module.exports = router;
