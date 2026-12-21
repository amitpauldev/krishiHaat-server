import mongoose from "mongoose";

const cropSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: [true, "Crop name is required"],
			trim: true,
			unique: true,
		},

		category: {
			type: String,
			required: [true, "Crop category is required"],
			trim: true,
		},

		season: {
			type: String,
			required: [true, "Crop season is required"],
			trim: true,
		},

		image: {
			type: String,
			required: [true, "Crop image is required"],
		},

		description: {
			type: String,
			trim: true,
			default: "",
		},

		isActive: {
			type: Boolean,
			default: false,
		},
	},
	{
		timestamps: true,
	},
);

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
