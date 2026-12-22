import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
	{
		batchId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Batch",
			required: true,
		},

		// Snapshot of batch information
		batchTitle: {
			type: String,
			required: true,
			trim: true,
		},
		cropName: {
			type: String,
			required: true,
			trim: true,
		},
		image: {
			type: String,
			required: true,
		},
		harvestDate: {
			type: Date,
			required: true,
		},
		operatorEmail: {
			type: String,
			required: true,
			lowercase: true,
			trim: true,
		},
		farmName: {
			type: String,
			required: true,
			trim: true,
		},

		// Buyer information
		buyerName: {
			type: String,
			required: true,
			trim: true,
		},
		buyerEmail: {
			type: String,
			required: true,
			lowercase: true,
			trim: true,
		},
		buyerPhone: {
			type: String,
			required: true,
			trim: true,
		},
		deliveryAddress: {
			type: String,
			required: true,
			trim: true,
		},
		deliveryDistrict: {
			type: String,
			required: true,
			trim: true,
		},

		// Order calculation
		quantityKg: {
			type: Number,
			required: true,
			min: 1,
		},
		pricePerKg: {
			type: Number,
			required: true,
			min: 0,
		},
		deliveryCharge: {
			type: Number,
			required: true,
			min: 0,
			default: 0,
		},
		totalAmount: {
			type: Number,
			required: true,
			min: 0,
		},

		// Order and payment status
		status: {
			type: String,
			enum: [
				"pending",
				"confirmed",
				"dispatched",
				"delivered",
				"failed",
				"cancelled",
			],
			default: "pending",
		},
		paymentStatus: {
			type: String,
			enum: ["unpaid", "paid", "refund_pending"],
			default: "unpaid",
		},

		// SSLCommerz transaction ID
		tranId: {
			type: String,
			required: true,
			unique: true,
			index: true,
		},
	},
	{
		timestamps: true,
	},
);

// Useful indexes for buyer and operator dashboards
orderSchema.index({ buyerEmail: 1, createdAt: -1 });
orderSchema.index({ operatorEmail: 1, createdAt: -1 });
orderSchema.index({ batchId: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

const Order = mongoose.model("Order", orderSchema);

export default Order;
