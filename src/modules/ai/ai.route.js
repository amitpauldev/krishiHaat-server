import express from "express";
// import verifyToken from "../../middleware/verifyToken.js";
import { createHarvestController } from "./ai.controller.js";

// A small per-warm-instance guard, not a distributed quota. Authentication
// prevents anonymous usage; use provider limits for aggregate deployment cost.
const createRateLimiter = ({
	limit = 8,
	globalLimit = 100,
	windowMs = 60000,
	clock = Date.now,
} = {}) => {
	let ends = 0;
	let total = 0;
	const counts = new Map();
	return (req, res, next) => {
		const now = clock();
		if (now >= ends) {
			ends = now + windowMs;
			total = 0;
			counts.clear();
		}
		// const key = req.user?.email;
		const key =
			process.env.VERCEL === "1"
				? req.get("x-vercel-forwarded-for") || req.ip
				: req.ip;
		const count = counts.get(key) || 0;
		if (count >= limit || total >= globalLimit) {
			res.set("Retry-After", String(Math.ceil((ends - now) / 1000)));
			return res.status(429).json({
				success: false,
				message: "Too many AI requests. Please try again shortly.",
			});
		}
		counts.set(key, count + 1);
		total++;
		next();
	};
};

// const createAiRouter = ({
// 	authenticate = verifyToken,
// 	assistant,
// 	rateLimiter = createRateLimiter(),
// } = {}) => {
// 	const router = express.Router();
// 	router.post(
// 		"/harvest-assistant",
// 		authenticate,
// 		rateLimiter,
// 		createHarvestController(assistant),
// 	);
// 	return router;
// };

const createAiRouter = ({
	assistant,
	rateLimiter = createRateLimiter(),
} = {}) => {
	const router = express.Router();
	router.post(
		"/harvest-assistant",
		rateLimiter,
		createHarvestController(assistant),
	);
	return router;
};

export { createAiRouter, createRateLimiter };
export default createAiRouter();
