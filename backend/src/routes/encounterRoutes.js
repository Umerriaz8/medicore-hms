const express = require("express");
const router = express.Router();
const controller = require("../controllers/encounterController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

router.use(authMiddleware);

router.get("/", controller.getAllEncounters);
router.get("/:id", controller.getEncounterById);
router.post("/", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "DOCTOR"]), controller.createEncounter);
router.put("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST", "DOCTOR"]), controller.updateEncounter);
router.delete("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN"]), controller.deleteEncounter);

module.exports = router;
