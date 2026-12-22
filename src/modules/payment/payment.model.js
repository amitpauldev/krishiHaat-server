import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
	{
		orderId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Order",
			required: true,
		},
		batchId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Batch",
			required: true,
		},
		tranId: {
			type: String,
			required: true,
			trim: true,
		},
		valId: {
			type: String,
			default: null,
		},
		amount: {
			type: Number,
			required: true,
			min: 0,
		},
		currency: {
			type: String,
			default: "BDT",
			uppercase: true,
		},
		status: {
			type: String,
			enum: ["VALID", "FAILED", "CANCELLED"],
			required: true,
		},
		cardType: {
			type: String,
			default: null,
		},
		buyerEmail: {
			type: String,
			required: true,
			lowercase: true,
		},
		operatorEmail: {
			type: String,
			required: true,
			lowercase: true,
		},
		cropName: {
			type: String,
			required: true,
		},
	},
	{
		timestamps: true,
	},
);

paymentSchema.index({ orderId: 1 });
paymentSchema.index({ tranId: 1 });
paymentSchema.index({ valId: 1 }, { unique: true, sparse: true });

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
