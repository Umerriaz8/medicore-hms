const express = require("express");
const router = express.Router();
const controller = require("../controllers/paymentController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

router.use(authMiddleware);
router.get("/", controller.getAllPayments);
router.get("/:id", controller.getPaymentById);
router.post("/", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST"]), controller.createPayment);
router.delete("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN"]), controller.deletePayment);

module.exports = router;
