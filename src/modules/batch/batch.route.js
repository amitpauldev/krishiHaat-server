import express from "express";
import batchController from "./batch.controller.js";

import verifyToken from "../../middleware/verifyToken.js";
import verifyOperator from "../../middleware/verifyOperator.js";

const router = express.Router();
const operatorStatsRouter = express.Router();

// Public routes
router.get("/", batchController.getAllBatches);
router.get("/:id", batchController.getBatchById);

// Verified operator routes
router.post("/", verifyToken, verifyOperator, batchController.createBatch);

router.patch("/:id", verifyToken, verifyOperator, batchController.updateBatch);

router.delete("/:id", verifyToken, verifyOperator, batchController.deleteBatch);

router.patch(
	"/:id/status",
	verifyToken,
	verifyOperator,
	batchController.updateBatchStatus,
);

router.get(
	"/:id/orders",
	verifyToken,
	verifyOperator,
	batchController.getBatchOrders,
);

// Operator dashboard statistics
operatorStatsRouter.get(
	"/operator/stats",
	verifyToken,
	verifyOperator,
	batchController.getOperatorStats,
);

export { operatorStatsRouter };

export default router;
