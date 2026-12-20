const express = require("express");
const router = express.Router();
const controller = require("../controllers/invoiceController");
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

router.use(authMiddleware);

router.get("/", controller.getAllInvoices);
router.get("/:id", controller.getInvoiceById);
router.post("/", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST"]), controller.createInvoice);
router.put("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN", "RECEPTIONIST"]), controller.updateInvoice);
router.delete("/:id", roleMiddleware(["SUPER_ADMIN", "ADMIN"]), controller.deleteInvoice);

module.exports = router;
