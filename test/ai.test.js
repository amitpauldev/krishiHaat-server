import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";

// The real auth middleware imports the application's environment config.
process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017";
process.env.DB_NAME ||= "krishihaat_test";
const {
	AssistantError, buildRecommendationPipeline, createHarvestAssistant, validateIntent,
} = await import("../src/modules/ai/ai.service.js");
const { createAiRouter, createRateLimiter } = await import("../src/modules/ai/ai.route.js");

const now = new Date("2026-12-26T12:00:00Z");
const intent = {
	intent: "search", language: "en", crop: "rice", district: "Jashore", quantityKg: 5, budget: 1000,
};

test("validate model output and reject invalid filter types or unknown categories", () => {
	assert.deepEqual(validateIntent(intent), {
		intent: "search", language: "en",
		filters: { crop: "rice", district: "Jashore", quantityKg: 5, budget: 1000 },
	});
	for (const invalid of [
		{ quantityKg: 0 }, { quantityKg: 1.5 }, { quantityKg: "5" },
		{ budget: -1 }, { crop: { $ne: "" } }, { district: ["Jashore"] },
		{ category: "All" }, { harvestMonth: "2026-13" }, { language: "xx" },
	]) {
		assert.throws(() => validateIntent({ ...intent, ...invalid }), AssistantError);
	}
});

test("database pipeline enforces availability, date, minimum order and budget including delivery", () => {
	const pipeline = buildRecommendationPipeline(validateIntent(intent).filters, now);
	assert.deepEqual(pipeline[0].$match, {
		status: "open", harvestDate: { $gt: now }, availableKg: { $gt: 0 },
		$or: [
			{ cropName: { $regex: "rice", $options: "i" } },
			{ title: { $regex: "rice", $options: "i" } },
		],
		district: { $regex: "^Jashore$", $options: "i" },
		$expr: { $and: [{ $gte: [5, "$minOrderKg"] }, { $lte: [5, "$availableKg"] }] },
	});
	assert.deepEqual(pipeline[1].$addFields.totalAmount, { $add: [{ $multiply: [5, "$pricePerKg"] }, "$deliveryCharge"] });
	assert.deepEqual(pipeline[2], { $match: { totalAmount: { $lte: 1000 } } });
	assert.deepEqual(pipeline[4], { $limit: 3 });
	assert.equal(pipeline[5].$project.operatorEmail, undefined);
});

test("budget-only requests use minimum order and regex is literal", () => {
	const pipeline = buildRecommendationPipeline({ crop: ".*", district: "A+B", budget: 500 }, now);
	assert.equal(pipeline[0].$match.$or[0].cropName.$regex, "\\.\\*");
	assert.equal(pipeline[0].$match.district.$regex, "^A\\+B$");
	assert.equal(pipeline[1].$addFields.quantityKg, "$minOrderKg");
	assert.deepEqual(pipeline[0].$match.$expr.$and[1], { $lte: ["$minOrderKg", "$availableKg"] });
});

test("harvest month uses Bangladesh time rather than server local time", () => {
	const pipeline = buildRecommendationPipeline({ harvestMonth: "2027-01" }, now);
	assert.equal(pipeline[0].$match.harvestDate.$gte.toISOString(), "2026-12-31T18:00:00.000Z");
	assert.equal(pipeline[0].$match.harvestDate.$lt.toISOString(), "2027-01-31T18:00:00.000Z");
});

test("assistant returns only database results and actionable detail links", async () => {
	const assistant = createHarvestAssistant({
		clock: () => now,
		interpret: async (message, date) => {
			assert.equal(message, "5 kg rice for 1000");
			assert.equal(date, now);
			return { ...intent, recommendations: [{ title: "Invented" }] };
		},
		search: async (filters, date) => {
			assert.equal(filters.quantityKg, 5);
			assert.equal(date, now);
			return [{ _id: "6b2c245d013d659b91f83a79", title: "Chinigura", totalAmount: 750 }];
		},
	});
	const response = await assistant("5 kg rice for 1000");
	assert.equal(response.status, "matches");
	assert.equal(response.recommendations.length, 1);
	assert.equal(response.recommendations[0].detailsPath, "/batches/6b2c245d013d659b91f83a79");
	assert.equal(response.recommendations[0].totalAmount, 750);
});

test("no inventory is invented when no batches match; reply supports Bangla", async () => {
	const assistant = createHarvestAssistant({
		interpret: async () => ({ intent: "search", language: "bn", crop: "mango" }),
		search: async () => [],
	});
	const response = await assistant("আম চাই");
	assert.equal(response.status, "no_matches");
	assert.deepEqual(response.recommendations, []);
	assert.match(response.reply, /ফসল/);
});

test("unrelated or ambiguous requests never query the database", async () => {
	for (const intent of ["other", "clarify"]) {
		const assistant = createHarvestAssistant({
			interpret: async () => ({ intent, language: "en" }),
			search: async () => assert.fail("Unexpected database query"),
		});
		assert.equal((await assistant("test")).status, intent);
	}
});

const withServer = async (router, callback) => {
	const app = express();
	app.use(express.json());
	app.use("/api/ai", router);
	const server = app.listen(0, "127.0.0.1");
	await new Promise((resolve) => server.once("listening", resolve));
	const url = "http://127.0.0.1:" + server.address().port + "/api/ai/harvest-assistant";
	try {
		await callback(url);
	} finally {
		await new Promise((resolve) => server.close(resolve));
	}
};

const fakeAuth = (req, res, next) => {
	if (!req.headers.authorization) return res.sendStatus(401);
	req.user = { email: "test@example.com" };
	next();
};

const post = (url, body, token = true) => fetch(url, {
	method: "POST",
	headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer fake" } : {}) },
	body: JSON.stringify(body),
});

test("HTTP endpoint validates input, requires authentication and returns recommendation payload", async () => {
	const assistant = createHarvestAssistant({
		interpret: async () => ({ intent: "search", language: "en", crop: "rice" }),
		search: async () => [{ _id: "id", title: "Rice", totalAmount: 100 }],
	});
	await withServer(createAiRouter({ authenticate: fakeAuth, assistant }), async (url) => {
		assert.equal((await post(url, { message: "rice" }, false)).status, 401);
		for (const body of [{}, { message: " " }, { message: {} }, { message: "x".repeat(501) }]) {
			assert.equal((await post(url, body)).status, 400);
		}
		const response = await post(url, { message: "rice" });
		assert.equal(response.status, 200);
		const payload = await response.json();
		assert.equal(payload.success, true);
		assert.equal(payload.data.recommendations[0].title, "Rice");
	});
});

test("HTTP endpoint handles missing key and rate limits without exposing secrets", async () => {
	const rateLimiter = createRateLimiter({ limit: 1 });
	await withServer(createAiRouter({
		authenticate: fakeAuth,
		assistant: async () => { throw new AssistantError(503, "Harvest Assistant is not configured yet."); },
		rateLimiter,
	}), async (url) => {
		const failure = await post(url, { message: "rice" });
		assert.equal(failure.status, 503);
		assert.equal((await failure.json()).success, false);
		const limited = await post(url, { message: "rice" });
		assert.equal(limited.status, 429);
		assert.ok(limited.headers.get("retry-after"));
	});
});

test("real assistant reports missing Gemini key without calling Gemini or MongoDB", async () => {
	const { harvestAssistant } = await import("../src/modules/ai/ai.service.js");
	const savedKey = process.env.GEMINI_API_KEY;
	delete process.env.GEMINI_API_KEY;
	try {
		await assert.rejects(() => harvestAssistant("rice"), (error) => error.status === 503);
	} finally {
		if (savedKey !== undefined) process.env.GEMINI_API_KEY = savedKey;
	}
});

test("actual auth middleware rejects an anonymous AI request", async () => {
	await withServer(createAiRouter(), async (url) => {
		const response = await post(url, { message: "rice" }, false);
		assert.equal(response.status, 401);
		assert.equal((await response.json()).success, false);
	});
});
