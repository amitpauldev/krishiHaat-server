import express from "express";
import cropController from "./crop.controller.js";
import verifyToken from "../../middleware/verifyToken.js";
import verifyAdmin from "../../middleware/verifyAdmin.js";

const router = express.Router();

// Public routes
router.get("/", cropController.getAllCrops);
router.get("/:id", cropController.getCropById);

// Admin-only routes
router.post("/", verifyToken, verifyAdmin, cropController.createCrop);

router.patch("/:id", verifyToken, verifyAdmin, cropController.updateCrop);

router.delete("/:id", verifyToken, verifyAdmin, cropController.deleteCrop);

export default router;
