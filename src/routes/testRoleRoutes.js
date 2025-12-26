import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  customerOnly,
  homemakerOnly,
  driverOnly,
} from "../controllers/testRoleController.js";

const router = express.Router();

router.get("/customer", protect, allowRoles("customer"), customerOnly);

router.get("/homemaker", protect, allowRoles("homemaker"), homemakerOnly);

router.get("/driver", protect, allowRoles("driver"), driverOnly);

export default router;
