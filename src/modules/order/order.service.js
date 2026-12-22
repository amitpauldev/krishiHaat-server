import crypto from "node:crypto";
import mongoose from "mongoose";

import Order from "./order.model.js";
import Batch from "../batch/batch.model.js";

const createOrder = async (orderData, buyer) => {
	const { batchId, buyerPhone, deliveryAddress, deliveryDistrict, quantityKg } =
		orderData;

	// 1. Validate batch ID
	if (!mongoose.Types.ObjectId.isValid(batchId)) {
		throw new Error("Invalid batch ID");
	}

	// 2. Find the batch
	const batch = await Batch.findById(batchId);

	if (!batch) {
		throw new Error("Batch not found");
	}

	// 3. Check batch availability
	if (batch.status !== "open") {
		throw new Error("This batch is not available for ordering");
	}

	if (new Date(batch.harvestDate) <= new Date()) {
		throw new Error("The harvest date has already passed");
	}

	if (batch.availableKg <= 0) {
		throw new Error("This batch is sold out");
	}

	// 4. Validate quantity
	const quantity = Number(quantityKg);

	if (!Number.isInteger(quantity)) {
		throw new Error("Quantity must be a whole number");
	}

	if (quantity < batch.minOrderKg) {
		throw new Error(`Minimum order quantity is ${batch.minOrderKg} kg`);
	}

	if (quantity > batch.availableKg) {
		throw new Error(`Only ${batch.availableKg} kg is currently available`);
	}

	// 5. Validate buyer information
	if (
		!buyerPhone?.trim() ||
		!deliveryAddress?.trim() ||
		!deliveryDistrict?.trim()
	) {
		throw new Error("All delivery information is required");
	}

	// 6. Calculate amount on the server
	const totalAmount = quantity * batch.pricePerKg + batch.deliveryCharge;

	// 7. Generate unique transaction ID
	const tranId = `KH-${crypto.randomUUID()}`;

	// 8. Create order
	const order = await Order.create({
		batchId: batch._id,

		batchTitle: batch.title,
		cropName: batch.cropName,
		image: batch.image,
		harvestDate: batch.harvestDate,
		operatorEmail: batch.operatorEmail,
		farmName: batch.farmName,

		buyerName: buyer.name,
		buyerEmail: buyer.email,
		buyerPhone: buyerPhone.trim(),
		deliveryAddress: deliveryAddress.trim(),
		deliveryDistrict: deliveryDistrict.trim(),

		quantityKg: quantity,
		pricePerKg: batch.pricePerKg,
		deliveryCharge: batch.deliveryCharge,
		totalAmount,

		status: "pending",
		paymentStatus: "unpaid",
		tranId,
	});

	return order;
};

// Get orders belonging to the logged-in buyer
const getMyOrders = async (buyerEmail, query = {}) => {
	const filter = {
		buyerEmail: buyerEmail.toLowerCase(),
	};

	if (query.status) {
		filter.status = query.status;
	}

	const orders = await Order.find(filter).sort({
		createdAt: -1,
	});

	return orders;
};

// Get one order belonging to the logged-in buyer
const getMyOrderById = async (orderId, buyerEmail) => {
	if (!mongoose.Types.ObjectId.isValid(orderId)) {
		throw new Error("Invalid order ID");
	}

	const order = await Order.findOne({
		_id: orderId,
		buyerEmail: buyerEmail.toLowerCase(),
	});

	if (!order) {
		throw new Error("Order not found");
	}

	return order;
};

const orderService = {
	createOrder,
	getMyOrders,
	getMyOrderById,
};

export default orderService;
