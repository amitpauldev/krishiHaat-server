import { env } from "../../config/env.js";
import paymentService from "./payment.service.js";

// Start payment
// Post: /api/payments/initiate
const initiatePayment = async (req, res) => {
	try {
		const { orderId } = req.body;

		if (!orderId) {
			return res.status(400).json({
				success: false,
				message: "Order ID is required",
			});
		}

		const result = await paymentService.initiatePayment(
			orderId,
			req.user.email,
		);

		return res.status(200).json({
			success: true,
			message: "Payment session created",
			data: result,
		});
	} catch (error) {
		return res.status(400).json({
			success: false,
			message: error.message,
		});
	}
};

// Successful payment callback
// Post: /api/payments/success
const paymentSuccess = async (req, res) => {
	try {
		const { val_id } = req.body;

		if (!val_id) {
			return res.redirect(`${env.clientUrl}/payment/failed`);
		}

		const payment = await paymentService.processSuccessfulPayment(val_id);

		return res.redirect(
			`${env.clientUrl}/payment/success?orderId=${payment.orderId}`,
		);
	} catch (error) {
		console.error("Payment success callback error:", error.message);

		return res.redirect(`${env.clientUrl}/payment/failed`);
	}
};

// Failed payment callback
// Post: /api/payments/fail
const paymentFail = async (req, res) => {
	try {
		const { tran_id } = req.body;

		if (tran_id) {
			await paymentService.processFailedPayment(tran_id, "FAILED");
		}

		return res.redirect(`${env.clientUrl}/payment/failed`);
	} catch (error) {
		console.error("Payment failure callback error:", error.message);

		return res.redirect(`${env.clientUrl}/payment/failed`);
	}
};

// Cancelled payment callback
// Post: /api/payments/cancel
const paymentCancel = async (req, res) => {
	try {
		const { tran_id } = req.body;

		if (tran_id) {
			await paymentService.processFailedPayment(tran_id, "CANCELLED");
		}

		return res.redirect(`${env.clientUrl}/payment/cancelled`);
	} catch (error) {
		console.error("Payment cancellation callback error:", error.message);

		return res.redirect(`${env.clientUrl}/payment/cancelled`);
	}
};

// SSLCommerz IPN callback
// Post: /api/payments/ipn
const paymentIPN = async (req, res) => {
	try {
		const { status, val_id, tran_id } = req.body;

		if (status === "VALID" && val_id) {
			await paymentService.processSuccessfulPayment(val_id);
		} else if (status === "FAILED" && tran_id) {
			await paymentService.processFailedPayment(tran_id, "FAILED");
		} else if (status === "CANCELLED" && tran_id) {
			await paymentService.processFailedPayment(tran_id, "CANCELLED");
		}

		return res.status(200).send("IPN received");
	} catch (error) {
		console.error("IPN processing error:", error.message);

		return res.status(500).send("IPN processing failed");
	}
};

const getAllPayments = async (req, res) => {
	res.set("Cache-Control", "private, no-store");
	try {
		const data = await paymentService.getAllPayments();
		return res.json({ success: true, message: "Payments retrieved", data });
	} catch (error) {
		console.error("Payment listing failed:", error.message);
		return res.status(500).json({ success: false, message: "Unable to load transactions." });
	}
};

const paymentController = {
	getAllPayments,
	initiatePayment,
	paymentSuccess,
	paymentFail,
	paymentCancel,
	paymentIPN,
};

export default paymentController;
