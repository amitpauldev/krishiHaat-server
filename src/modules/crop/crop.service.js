import Crop from "./crop.model.js";

// Get all crops
const getAllCrops = async (query = {}) => {
	const filter = {};

	// Optional status filter
	if (query.isActive !== undefined) {
		filter.isActive = query.isActive === "true";
	}

	// Optional category filter
	if (query.category) {
		filter.category = query.category;
	}

	return await Crop.find(filter).sort({ createdAt: -1 });
};

// Get a single crop by ID
const getCropById = async (id) => {
	return await Crop.findById(id);
};

// Create a new crop
const createCrop = async (cropData) => {
	return await Crop.create(cropData);
};

// Update a crop
const updateCrop = async (id, cropData) => {
	return await Crop.findByIdAndUpdate(id, cropData, {
		new: true,
		runValidators: true,
	});
};

// Delete a crop
const deleteCrop = async (id) => {
	return await Crop.findByIdAndDelete(id);
};

const cropService = {
	getAllCrops,
	getCropById,
	createCrop,
	updateCrop,
	deleteCrop,
};

export default cropService;
