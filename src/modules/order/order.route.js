import express from "express";

import orderController from "./order.controller.js";

import verifyToken from "../../middleware/verifyToken.js";
import verifyUser from "../../middleware/verifyUser.js";

const router = express.Router();

// All order routes require an authenticated buyer
router.use(verifyToken, verifyUser);

// Create a new pre-order
router.post("/", orderController.createOrder);

// Get logged-in buyer's orders
router.get("/my-orders", orderController.getMyOrders);

// Get one order belonging to the logged-in buyer
router.get("/:id", orderController.getMyOrderById);

export default router;
