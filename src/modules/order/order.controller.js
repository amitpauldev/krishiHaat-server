import orderService from "./order.service.js";

//Post: /api/orders
const createOrder = async (req, res) => {
	try {
		const order = await orderService.createOrder(req.body, req.user);

		return res.status(201).json({
			success: true,
			message: "Order created successfully",
			data: order,
		});
	} catch (error) {
		return res.status(400).json({
			success: false,
			message: error.message || "Failed to create order",
		});
	}
};

//Get: /api/orders/my-orders
const getMyOrders = async (req, res) => {
	try {
		const orders = await orderService.getMyOrders(req.user.email, req.query);

		return res.status(200).json({
			success: true,
			message: "Orders retrieved successfully",
			data: orders,
		});
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: error.message || "Failed to retrieve orders",
		});
	}
};

//Get: /api/orders/:id
const getMyOrderById = async (req, res) => {
	try {
		const order = await orderService.getMyOrderById(
			req.params.id,
			req.user.email,
		);

		return res.status(200).json({
			success: true,
			message: "Order retrieved successfully",
			data: order,
		});
	} catch (error) {
		const statusCode = error.message === "Order not found" ? 404 : 400;

		return res.status(statusCode).json({
			success: false,
			message: error.message || "Failed to retrieve order",
		});
	}
};

const orderController = {
	createOrder,
	getMyOrders,
	getMyOrderById,
};

export default orderController;
