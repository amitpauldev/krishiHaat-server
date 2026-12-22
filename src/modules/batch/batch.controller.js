import mongoose from "mongoose";
import batchService from "./batch.service.js";

// GET: /api/batches
const getAllBatches = async (req, res) => {
	try {
		const batches = await batchService.getAllBatches(req.query);

		res.status(200).json({
			success: true,
			message: "Batches retrieved successfully",
			data: batches,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
};

// GET: /api/batches/:id
const getBatchById = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid batch ID",
			});
		}

		const batch = await batchService.getBatchById(id);

		if (!batch) {
			return res.status(404).json({
				success: false,
				message: "Batch not found",
			});
		}

		res.status(200).json({
			success: true,
			message: "Batch retrieved successfully",
			data: batch,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: error.message,
		});
	}
};

// POST: /api/batches
const createBatch = async (req, res) => {
	try {
		const batch = await batchService.createBatch(req.body, req.user);

		res.status(201).json({
			success: true,
			message: "Batch created successfully",
			data: batch,
		});
	} catch (error) {
		res.status(400).json({
			success: false,
			message: error.message,
		});
	}
};

// PATCH: /api/batches/:id
const updateBatch = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid batch ID",
			});
		}

		const batch = await batchService.updateBatch(id, req.body, req.user.email);

		res.status(200).json({
			success: true,
			message: "Batch updated successfully",
			data: batch,
		});
	} catch (error) {
		const statusCode = error.message.includes("not found") ? 404 : 400;

		res.status(statusCode).json({
			success: false,
			message: error.message,
		});
	}
};

// DELETE: /api/batches/:id
const deleteBatch = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid batch ID",
			});
		}

		await batchService.deleteBatch(id, req.user.email);

		res.status(200).json({
			success: true,
			message: "Batch deleted successfully",
		});
	} catch (error) {
		const statusCode = error.message.includes("not found") ? 404 : 400;

		res.status(statusCode).json({
			success: false,
			message: error.message,
		});
	}
};

// PATCH: /api/batches/:id/status
const updateBatchStatus = async (req, res) => {
	try {
		const { id } = req.params;
		const { status } = req.body;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid batch ID",
			});
		}

		if (!status) {
			return res.status(400).json({
				success: false,
				message: "New batch status is required",
			});
		}

		const batch = await batchService.updateBatchStatus(
			id,
			status,
			req.user.email,
		);

		res.status(200).json({
			success: true,
			message: `Batch status updated to ${status}`,
			data: batch,
		});
	} catch (error) {
		const statusCode = error.message.includes("not found") ? 404 : 400;

		res.status(statusCode).json({
			success: false,
			message: error.message,
		});
	}
};

// GET: /api/batches/:id/orders
const getBatchOrders = async (req, res) => {
	try {
		const { id } = req.params;

		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(400).json({
				success: false,
				message: "Invalid batch ID",
			});
		}

		const orders = await batchService.getBatchOrders(id, req.user.email);

		res.status(200).json({
			success: true,
			message: "Batch orders retrieved successfully",
			data: orders,
		});
	} catch (error) {
		const statusCode = error.message.includes("not found") ? 404 : 400;

		res.status(statusCode).json({
			success: false,
			message: error.message,
		});
	}
};

// GET: /api/operator/stats
const getOperatorStats = async (req, res) => {
	try {
		const stats = await batchService.getOperatorStats(req.user.email);

		res.status(200).json({
			success: true,
			message: "Operator statistics retrieved successfully",
			data: stats,
		});
	} catch (error) {
		res.status(500).json({
			success: false,
			message: "Failed to retrieve operator statistics",
			error: error.message,
		});
	}
};

const batchController = {
	getAllBatches,
	getBatchById,
	createBatch,
	updateBatch,
	deleteBatch,
	updateBatchStatus,
	getBatchOrders,
	getOperatorStats,
};

export default batchController;
