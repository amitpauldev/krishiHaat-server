import express from "express";

import paymentController from "./payment.controller.js";

import verifyToken from "../../middleware/verifyToken.js";
import verifyUser from "../../middleware/verifyUser.js";

const router = express.Router();

// Buyer initiates payment
router.post(
	"/initiate",
	verifyToken,
	verifyUser,
	paymentController.initiatePayment,
);

// SSLCommerz callbacks
router.post("/success", paymentController.paymentSuccess);
router.post("/fail", paymentController.paymentFail);
router.post("/cancel", paymentController.paymentCancel);

// Server-to-server notification
router.post("/ipn", paymentController.paymentIPN);

export default router;
