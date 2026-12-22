import paymentService from "./payment.service.js";

// Start payment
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
const paymentSuccess = async (req, res) => {
	try {
		const { val_id } = req.body;

		if (!val_id) {
			return res.redirect(`${process.env.CLIENT_URL}/payment/failed`);
		}

		const payment = await paymentService.processSuccessfulPayment(val_id);

		return res.redirect(
			`${process.env.CLIENT_URL}/payment/success?orderId=${payment.orderId}`,
		);
	} catch (error) {
		console.error("Payment success callback error:", error.message);

		return res.redirect(`${process.env.CLIENT_URL}/payment/failed`);
	}
};

// Failed payment callback
const paymentFail = async (req, res) => {
	try {
		const { tran_id } = req.body;

		if (tran_id) {
			await paymentService.processFailedPayment(tran_id, "FAILED");
		}

		return res.redirect(`${process.env.CLIENT_URL}/payment/failed`);
	} catch (error) {
		console.error("Payment failure callback error:", error.message);

		return res.redirect(`${process.env.CLIENT_URL}/payment/failed`);
	}
};

// Cancelled payment callback
const paymentCancel = async (req, res) => {
	try {
		const { tran_id } = req.body;

		if (tran_id) {
			await paymentService.processFailedPayment(tran_id, "CANCELLED");
		}

		return res.redirect(`${process.env.CLIENT_URL}/payment/cancelled`);
	} catch (error) {
		console.error("Payment cancellation callback error:", error.message);

		return res.redirect(`${process.env.CLIENT_URL}/payment/cancelled`);
	}
};

// SSLCommerz IPN callback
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

const paymentController = {
	initiatePayment,
	paymentSuccess,
	paymentFail,
	paymentCancel,
	paymentIPN,
};

export default paymentController;
