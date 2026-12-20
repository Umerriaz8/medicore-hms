const express = require("express");
const router = express.Router();
const controller = require("../controllers/appointmentController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

router.use(authMiddleware);

router.get("/", controller.getAllAppointments);
router.get("/:id", controller.getAppointmentById);
router.post("/", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "DOCTOR"]), controller.createAppointment);
router.put("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "DOCTOR"]), controller.updateAppointment);
router.delete("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN"]), controller.deleteAppointment);

module.exports = router;
