import mongoose from "mongoose";
import cropService from "./crop.service.js";

// GET: /api/crops
const getAllCrops = async (req, res) => {
	try {
		const crops = await cropService.getAllCrops(req.query);

		res.status(200).json({
			success: true,
			message: "Crops retrieved successfully",
			data: crops,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Failed to retrieve crops",
			error: error.message,
		});
	}
};

// GET: /api/crops/:id
const getCropById = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid crop ID",
			});
		}

		const crop = await cropService.getCropById(id);

		if (!crop) {
			return res.status(404).json({
				success: false,
				message: "Crop not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Crop retrieved successfully",
			data: crop,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Failed to retrieve crop",
			error: error.message,
		});
	}
};

// POST: /api/crops
const createCrop = async (req, res) => {
	try {
		const crop = await cropService.createCrop(req.body);

		res.status(201).json({
			success: true,
			message: "Crop created successfully",
			data: crop,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				success: false,
				message: "A crop with this name already exists",
			});
		}

		if (error.name === "ValidationError") {
			return res.status(400).json({
				success: false,
				message: error.message,
			});
		}

		res.status(500).json({
			success: false,
			message: "Failed to create crop",
			error: error.message,
		});
	}
};

// PATCH: /api/crops/:id
const updateCrop = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid crop ID",
			});
		}

		const crop = await cropService.updateCrop(id, req.body);

		if (!crop) {
			return res.status(404).json({
				success: false,
				message: "Crop not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Crop updated successfully",
			data: crop,
		});
	} catch (error) {
		if (error.code === 11000) {
			return res.status(409).json({
				success: false,
				message: "A crop with this name already exists",
			});
		}

		if (error.name === "ValidationError") {
			return res.status(400).json({
				success: false,
				message: error.message,
			});
		}

		res.status(500).json({
			success: false,
			message: "Failed to update crop",
			error: error.message,
		});
	}
};

// DELETE: /api/crops/:id
const deleteCrop = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid crop ID",
			});
		}

		const crop = await cropService.deleteCrop(id);

		if (!crop) {
			return res.status(404).json({
				success: false,
				message: "Crop not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Crop deleted successfully",
			data: crop,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Failed to delete crop",
			error: error.message,
		});
	}
};
// The current deleteCrop() implementation is intentionally basic.
// Your assignment requires preventing deletion if a batch uses that crop.

// When we build the batch module, we'll enforce this rule by checking the batches collection before deletion.
// If a batch references the crop, the API should reject deletion and tell the admin to deactivate it instead.

const cropController = {
	getAllCrops,
	getCropById,
	createCrop,
	updateCrop,
	deleteCrop,
};

export default cropController;
