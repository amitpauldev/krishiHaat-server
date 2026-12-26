import mongoose from "mongoose";
import { randomUUID } from "crypto";

import Payment from "./payment.model.js";
import Order from "../order/order.model.js";
import Batch from "../batch/batch.model.js";
import { env } from "../../config/env.js";

const SSL_BASE_URL =
	env.SSLCOMMERZ_IS_SANDBOX === "true"
		? "https://sandbox.sslcommerz.com"
		: "https://securepay.sslcommerz.com";

// Initiate payment
const initiatePayment = async (orderId, buyerEmail) => {
	const order = await Order.findOne({
		_id: orderId,
		buyerEmail,
	});

	if (!order) {
		throw new Error("Order not found");
	}

	if (!["pending", "failed"].includes(order.status)) {
		throw new Error("This order cannot be paid");
	}

	if (order.paymentStatus === "paid") {
		throw new Error("This order has already been paid");
	}

	const batch = await Batch.findOne({
		_id: order.batchId,
		status: "open",
		harvestDate: { $gt: new Date() },
		availableKg: { $gte: order.quantityKg },
	});

	if (!batch) {
		throw new Error("This batch is no longer available");
	}

	if (order.quantityKg > batch.availableKg) {
		throw new Error("Insufficient available quantity");
	}

	const tranId = `KH-${randomUUID()}`;

	// Save a fresh transaction ID for this payment attempt.
	order.tranId = tranId;
	await order.save();

	const paymentData = new URLSearchParams({
		store_id: env.SSLCOMMERZ_STORE_ID,
		store_passwd: env.SSLCOMMERZ_STORE_PASSWORD,

		total_amount: Number(order.totalAmount).toFixed(2),
		currency: "BDT",
		tran_id: tranId,

		success_url: `${env.serverUrl}/api/payments/success`,
		fail_url: `${env.serverUrl}/api/payments/fail`,
		cancel_url: `${env.serverUrl}/api/payments/cancel`,
		ipn_url: `${env.serverUrl}/api/payments/ipn`,

		cus_name: order.buyerName,
		cus_email: order.buyerEmail,
		cus_add1: order.deliveryAddress,
		cus_city: order.deliveryDistrict,
		cus_country: "Bangladesh",
		cus_phone: order.buyerPhone,

		shipping_method: "NO",
		product_name: order.cropName,
		product_category: batch.category, //"Agriculture"
		product_profile: "general",

		value_a: String(order._id),
	});

	const response = await fetch(`${SSL_BASE_URL}/gwprocess/v4/api.php`, {
		method: "POST",
		headers: {
			"Content-Type": "application/x-www-form-urlencoded",
		},
		body: paymentData,
	});

	const result = await response.json();

	if (!response.ok || result.status !== "SUCCESS" || !result.GatewayPageURL) {
		throw new Error(
			result.failedreason || "Unable to initiate SSLCommerz payment",
		);
	}

	return {
		gatewayUrl: result.GatewayPageURL,
		tranId,
	};
};

// Validate payment directly with SSLCommerz
const validatePayment = async (valId) => {
	const params = new URLSearchParams({
		val_id: valId,
		store_id: env.SSLCOMMERZ_STORE_ID,
		store_passwd: env.SSLCOMMERZ_STORE_PASSWORD,
		format: "json",
		v: "1",
	});

	const response = await fetch(
		`${SSL_BASE_URL}/validator/api/validationserverAPI.php?${params}`,
	);

	if (!response.ok) {
		throw new Error("SSLCommerz validation request failed");
	}

	const result = await response.json();

	if (!["VALID", "VALIDATED"].includes(result.status)) {
		throw new Error("Payment validation failed");
	}

	return result;
};

// Process a successfully validated payment
const processSuccessfulPayment = async (valId) => {
	const result = await validatePayment(valId);

	const order = await Order.findOne({
		tranId: result.tran_id,
	});

	if (!order) {
		throw new Error("No order found for this transaction");
	}

	// Verify the gateway's amount and currency against our own order.
	const gatewayAmount = Number(result.amount);
	const orderAmount = Number(order.totalAmount);

	if (
		!Number.isFinite(gatewayAmount) ||
		Math.abs(gatewayAmount - orderAmount) > 0.01 ||
		result.currency !== "BDT"
	) {
		throw new Error("Payment amount or currency mismatch");
	}

	// A risky transaction must not be treated as automatically approved.
	if (Number(result.risk_level) === 1) {
		throw new Error("Payment requires additional risk verification");
	}

	const session = await mongoose.startSession();

	try {
		let outcome;

		await session.withTransaction(async () => {
			// Make callback processing idempotent.
			const existingPayment = await Payment.findOne({
				valId: result.val_id,
			}).session(session);

			if (existingPayment) {
				outcome = existingPayment;
				return;
			}

			const currentOrder = await Order.findById(order._id).session(session);

			if (!currentOrder) {
				throw new Error("Order not found");
			}

			if (currentOrder.paymentStatus === "paid") {
				throw new Error("Order has already been paid");
			}

			const batch = await Batch.findOneAndUpdate(
				{
					_id: currentOrder.batchId,
					status: "open",
					harvestDate: { $gt: new Date() },
					availableKg: { $gte: currentOrder.quantityKg },
				},
				{
					$inc: {
						availableKg: -currentOrder.quantityKg,
					},
				},
				{
					new: true,
					session,
				},
			);

			let paymentOrderStatus;
			let paymentStatus;

			if (batch) {
				// Stock was successfully reserved after payment validation.
				paymentOrderStatus = "confirmed";
				paymentStatus = "paid";
			} else {
				// Money was received, but the batch could not be reserved.
				// This needs a manual refund or a separate refund workflow.
				paymentOrderStatus = "cancelled";
				paymentStatus = "refund_pending";
			}

			currentOrder.status = paymentOrderStatus;
			currentOrder.paymentStatus = paymentStatus;

			await currentOrder.save({ session });

			const [payment] = await Payment.create(
				[
					{
						orderId: currentOrder._id,
						batchId: currentOrder.batchId,
						tranId: result.tran_id,
						valId: result.val_id,
						amount: gatewayAmount,
						currency: result.currency,
						status: "VALID",
						cardType: result.card_type || null,
						buyerEmail: currentOrder.buyerEmail,
						operatorEmail: currentOrder.operatorEmail,
						cropName: currentOrder.cropName,
					},
				],
				{ session },
			);

			outcome = payment;
		});

		return outcome;
	} finally {
		await session.endSession();
	}
};

// Process failed or cancelled payments
const processFailedPayment = async (tranId, status) => {
	if (!["FAILED", "CANCELLED"].includes(status)) {
		throw new Error("Invalid payment status");
	}

	const session = await mongoose.startSession();

	try {
		let payment;

		await session.withTransaction(async () => {
			const order = await Order.findOne({ tranId }).session(session);

			if (!order) {
				throw new Error("Order not found");
			}

			// Do not overwrite a successful payment.
			if (order.paymentStatus === "paid") {
				return;
			}

			order.status = status === "FAILED" ? "failed" : "cancelled";
			order.paymentStatus = "unpaid";

			await order.save({ session });

			const existingPayment = await Payment.findOne({
				tranId,
				status,
			}).session(session);

			if (existingPayment) {
				payment = existingPayment;
				return;
			}

			const [createdPayment] = await Payment.create(
				[
					{
						orderId: order._id,
						batchId: order.batchId,
						tranId,
						amount: order.totalAmount,
						currency: "BDT",
						status,
						buyerEmail: order.buyerEmail,
						operatorEmail: order.operatorEmail,
						cropName: order.cropName,
					},
				],
				{ session },
			);

			payment = createdPayment;
		});

		return payment;
	} finally {
		await session.endSession();
	}
};

const getAllPayments = () =>
	Payment.find()
		.select("tranId buyerEmail operatorEmail cropName amount currency cardType status createdAt")
		.sort({ createdAt: -1, _id: -1 })
		.lean();

const paymentService = {
	getAllPayments,
	initiatePayment,
	processSuccessfulPayment,
	processFailedPayment,
};

export default paymentService;
