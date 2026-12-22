import mongoose from "mongoose";

const batchSchema = new mongoose.Schema(
	{
		cropId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Crop", // Reference to the Crop model
			required: [true, "Crop ID is required"],
		},

		// Crop information copied when the batch is created
		cropName: {
			type: String,
			required: true,
			trim: true,
		},

		category: {
			type: String,
			required: true,
			trim: true,
		},

		title: {
			type: String,
			required: [true, "Batch title is required"],
			trim: true,
		},

		description: {
			type: String,
			required: [true, "Description is required"],
			trim: true,
		},

		image: {
			type: String,
			required: [true, "Batch image is required"],
		},

		district: {
			type: String,
			required: [true, "District is required"],
			trim: true,
		},

		harvestDate: {
			type: Date, // order close date
			required: [true, "Harvest date is required"],
		},

		totalKg: {
			type: Number,
			required: true,
			min: [1, "Total quantity must be positive"],
		},

		availableKg: {
			type: Number,
			required: true,
			min: [0, "Available quantity cannot be negative"],
		},

		pricePerKg: {
			type: Number,
			required: true,
			min: [0.01, "Price must be greater than zero"],
		},

		minOrderKg: {
			type: Number,
			required: true,
			min: [1, "Minimum order must be positive"],
		},

		deliveryCharge: {
			type: Number,
			required: true,
			min: [0, "Delivery charge cannot be negative"],
			default: 0,
		},

		status: {
			type: String,
			enum: ["open", "dispatched", "delivered", "cancelled"],
			default: "open",
		},

		// Operator information copied from the logged-in user
		operatorName: {
			type: String,
			required: true,
		},

		operatorEmail: {
			type: String,
			required: true,
			lowercase: true,
		},

		farmName: {
			type: String,
			required: true,
		},
	},
	{
		timestamps: true,
	},
);

// Useful indexes for common queries
batchSchema.index({ status: 1, createdAt: -1 });
batchSchema.index({ operatorEmail: 1, createdAt: -1 });
batchSchema.index({ cropId: 1 });

const Batch = mongoose.model("Batch", batchSchema);

export default Batch;
