import mongoose from "mongoose";
import Batch from "./batch.model.js";
import Crop from "../crop/crop.model.js";

// Get all batches with optional filters
const getAllBatches = async (query = {}) => {
	const filter = {};

	if (query.status) {
		filter.status = query.status;
	}

	if (query.cropId) {
		if (!mongoose.Types.ObjectId.isValid(query.cropId)) {
			throw new Error("Invalid crop ID");
		}

		filter.cropId = query.cropId;
	}

	if (query.district) {
		filter.district = {
			$regex: query.district,
			$options: "i",
		};
	}

	// Public batch listing: only show batches that are open
	// unless a status filter is explicitly provided.
	if (!query.status) {
		filter.status = "open";
	}

	return await Batch.find(filter)
		.sort({ createdAt: -1 })
		.populate("cropId", "name category image season");
};

// Get one batch
const getBatchById = async (id) => {
	return await Batch.findById(id).populate(
		"cropId",
		"name category image season",
	);
};

// Create a batch
const createBatch = async (batchData, operator) => {
	const crop = await Crop.findById(batchData.cropId);

	if (!crop) {
		throw new Error("Crop not found");
	}

	if (!crop.isActive) {
		throw new Error("This crop is inactive and cannot be used");
	}

	const harvestDate = new Date(batchData.harvestDate);

	if (Number.isNaN(harvestDate.getTime()) || harvestDate <= new Date()) {
		throw new Error("Harvest date must be a valid future date");
	}

	const totalKg = Number(batchData.totalKg);
	const minOrderKg = Number(batchData.minOrderKg);
	const pricePerKg = Number(batchData.pricePerKg);
	const deliveryCharge = Number(batchData.deliveryCharge ?? 0);

	if (!Number.isFinite(totalKg) || !Number.isInteger(totalKg) || totalKg <= 0) {
		throw new Error("Total quantity must be a positive whole number");
	}

	if (
		!Number.isInteger(minOrderKg) ||
		minOrderKg <= 0 ||
		minOrderKg > totalKg
	) {
		throw new Error(
			"Minimum order must be positive and cannot exceed total quantity",
		);
	}

	if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
		throw new Error("Price per kg must be greater than zero");
	}

	if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) {
		throw new Error("Delivery charge cannot be negative");
	}

	const newBatch = {
		cropId: crop._id,
		cropName: crop.name,
		category: crop.category,

		title: batchData.title,
		description: batchData.description,
		image: batchData.image,
		district: batchData.district,
		harvestDate,

		totalKg,
		availableKg: totalKg,
		pricePerKg,
		minOrderKg,
		deliveryCharge,

		// Always set these on the server
		status: "open",
		operatorName: operator.name,
		operatorEmail: operator.email,
		farmName: operator.farmName,
	};

	return await Batch.create(newBatch);
};

// Update a batch
const updateBatch = async (id, updateData, operatorEmail) => {
	const batch = await Batch.findOne({
		_id: id,
		operatorEmail,
	});

	if (!batch) {
		throw new Error("Batch not found or you do not own this batch");
	}

	if (batch.status !== "open") {
		throw new Error("Only open batches can be edited");
	}

	// Prevent clients from changing protected fields
	const allowedFields = [
		"title",
		"description",
		"image",
		"district",
		"harvestDate",
		"totalKg",
		"pricePerKg",
		"minOrderKg",
		"deliveryCharge",
	];

	const updates = {};

	for (const field of allowedFields) {
		if (updateData[field] !== undefined) {
			updates[field] = updateData[field];
		}
	}

	if (updates.harvestDate !== undefined) {
		const date = new Date(updates.harvestDate);

		if (Number.isNaN(date.getTime()) || date <= new Date()) {
			throw new Error("Harvest date must be a valid future date");
		}

		updates.harvestDate = date;
	}

	const soldKg = batch.totalKg - batch.availableKg;

	if (updates.totalKg !== undefined) {
		const newTotalKg = Number(updates.totalKg);

		if (
			!Number.isInteger(newTotalKg) ||
			newTotalKg <= 0 ||
			newTotalKg < soldKg
		) {
			throw new Error(
				`Total quantity cannot be less than the already sold quantity (${soldKg} kg)`,
			);
		}

		updates.totalKg = newTotalKg;
		updates.availableKg = newTotalKg - soldKg;
	}

	if (updates.pricePerKg !== undefined) {
		updates.pricePerKg = Number(updates.pricePerKg);

		if (!Number.isFinite(updates.pricePerKg) || updates.pricePerKg <= 0) {
			throw new Error("Price per kg must be greater than zero");
		}
	}

	if (updates.minOrderKg !== undefined) {
		updates.minOrderKg = Number(updates.minOrderKg);

		const effectiveTotalKg = updates.totalKg ?? batch.totalKg;

		if (
			!Number.isInteger(updates.minOrderKg) ||
			updates.minOrderKg <= 0 ||
			updates.minOrderKg > effectiveTotalKg
		) {
			throw new Error("Invalid minimum order quantity");
		}
	}

	if (updates.deliveryCharge !== undefined) {
		updates.deliveryCharge = Number(updates.deliveryCharge);

		if (
			!Number.isFinite(updates.deliveryCharge) ||
			updates.deliveryCharge < 0
		) {
			throw new Error("Delivery charge cannot be negative");
		}
	}

	return await Batch.findByIdAndUpdate(
		id,
		{ $set: updates },
		{
			new: true,
			runValidators: true,
		},
	);
};

// Delete a batch only when it has no confirmed orders
const deleteBatch = async (id, operatorEmail) => {
	const batch = await Batch.findOne({
		_id: id,
		operatorEmail,
	});

	if (!batch) {
		throw new Error("Batch not found or you do not own this batch");
	}

	const ordersCollection = mongoose.connection.collection("orders");

	const confirmedOrder = await ordersCollection.findOne({
		batchId: batch._id,
		status: {
			$in: ["confirmed", "dispatched", "delivered"],
		},
	});

	if (confirmedOrder) {
		throw new Error("This batch has confirmed orders and cannot be deleted");
	}

	return await Batch.findByIdAndDelete(id);
};

// Change batch status
const updateBatchStatus = async (id, newStatus, operatorEmail) => {
	const allowedTransitions = {
		open: ["dispatched", "cancelled"],
		dispatched: ["delivered"],
		delivered: [],
		cancelled: [],
	};

	if (!["open", "dispatched", "delivered", "cancelled"].includes(newStatus)) {
		throw new Error("Invalid batch status");
	}

	const batch = await Batch.findOne({
		_id: id,
		operatorEmail,
	});

	if (!batch) {
		throw new Error("Batch not found or you do not own this batch");
	}

	if (!allowedTransitions[batch.status].includes(newStatus)) {
		throw new Error(`Batch cannot change from ${batch.status} to ${newStatus}`);
	}

	const session = await mongoose.startSession();

	try {
		let updatedBatch;

		await session.withTransaction(async () => {
			updatedBatch = await Batch.findOneAndUpdate(
				{
					_id: id,
					operatorEmail,
					status: batch.status,
				},
				{
					$set: { status: newStatus },
				},
				{
					new: true,
					session,
				},
			);

			if (!updatedBatch) {
				throw new Error("Batch status changed. Please try again.");
			}

			const ordersCollection = mongoose.connection.collection("orders");

			if (newStatus === "dispatched") {
				await ordersCollection.updateMany(
					{
						batchId: batch._id,
						status: "confirmed",
					},
					{
						$set: { status: "dispatched" },
					},
					{ session },
				);
			}

			if (newStatus === "delivered") {
				await ordersCollection.updateMany(
					{
						batchId: batch._id,
						status: "dispatched",
					},
					{
						$set: { status: "delivered" },
					},
					{ session },
				);
			}

			if (newStatus === "cancelled") {
				await ordersCollection.updateMany(
					{
						batchId: batch._id,
						status: "confirmed",
						paymentStatus: "paid",
					},
					{
						$set: {
							status: "cancelled",
							paymentStatus: "refund_pending",
						},
					},
					{ session },
				);
			}
		});

		return updatedBatch;
	} finally {
		await session.endSession();
	}
};

// Get orders belonging to an operator's batch
const getBatchOrders = async (id, operatorEmail) => {
	const batch = await Batch.findOne({
		_id: id,
		operatorEmail,
	});

	if (!batch) {
		throw new Error("Batch not found or you do not own this batch");
	}

	const ordersCollection = mongoose.connection.collection("orders");

	return await ordersCollection
		.find({ batchId: batch._id })
		.sort({ createdAt: -1 })
		.toArray();
};

// Operator dashboard statistics
const getOperatorStats = async (operatorEmail) => {
	const batches = await Batch.find({ operatorEmail })
		.select("title status totalKg availableKg harvestDate")
		.sort({ harvestDate: 1 }).lean();

	// Count a sale once, only while its order remains paid.
	const sales = await mongoose.connection.collection("payments").aggregate([
		{ $match: { operatorEmail, status: "VALID", batchId: { $in: batches.map(b => b._id) } } },
		{ $sort: { createdAt: 1 } },
		{ $group: { _id: "$orderId", payment: { $first: "$$ROOT" } } },
		{ $lookup: { from: "orders", localField: "_id", foreignField: "_id", as: "order" } },
		{ $unwind: "$order" },
		{ $match: { "order.paymentStatus": "paid", "order.operatorEmail": operatorEmail } },
		{ $project: {
			amount: "$payment.amount", crop: "$payment.cropName",
			batch: "$payment.batchId", kg: "$order.quantityKg",
			month: { $dateToString: { format: "%Y-%m", date: "$payment.createdAt", timezone: "Asia/Dhaka" } },
		} },
	]).toArray();

	const now = new Date(Date.now() + 6 * 3600000); // Bangladesh standard time
	const months = new Map();
	for (let i = 7; i >= 0; i--) {
		const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
		months.set(date.toISOString().slice(0, 7), 0);
	}
	const crops = new Map();
	const sold = new Map();
	let totalRevenue = 0;
	let totalKgSold = 0;
	for (const { amount, kg, month, crop, batch } of sales) {
		totalRevenue += amount;
		totalKgSold += kg;
		if (months.has(month)) months.set(month, months.get(month) + amount);
		crops.set(crop, (crops.get(crop) ?? 0) + amount);
		sold.set(String(batch), (sold.get(String(batch)) ?? 0) + kg);
	}
	const openBatchDetails = batches.filter(b => b.status === "open");
	return {
		totalBatches: batches.length, openBatches: openBatchDetails.length,
		totalRevenue, totalKgSold, openBatchDetails,
		monthlyRevenue: Array.from(months, ([month, amount]) => ({ month, amount })),
		revenueByCrop: Array.from(crops, ([crop, amount]) => ({ crop, amount }))
			.sort((a, b) => b.amount - a.amount),
		kgSoldByBatch: batches.map(({ _id, title }) => ({ _id, title, kg: sold.get(String(_id)) ?? 0 }))
			.filter(b => b.kg > 0).sort((a, b) => b.kg - a.kg).slice(0, 5),
	};
};

const batchService = {
	getAllBatches,
	getBatchById,
	createBatch,
	updateBatch,
	deleteBatch,
	updateBatchStatus,
	getBatchOrders,
	getOperatorStats,
};

export default batchService;
