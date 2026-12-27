import { AssistantError, harvestAssistant } from "./ai.service.js";

const createHarvestController = (assistant = harvestAssistant) => async (req, res) => {
	const message = req.body?.message;
	if (typeof message !== "string" || !message.trim() || message.trim().length > 500) {
		return res.status(400).json({
			success: false,
			message: "Please provide a harvest question of 1–500 characters.",
		});
	}

	try {
		const { history = [] } = req.body;
		if (!Array.isArray(history) || history.length > 10 || history.some(entry =>
			!["user", "assistant"].includes(entry?.role) ||
			typeof entry.text !== "string" || !entry.text.trim() ||
			entry.text.length > (entry.role === "assistant" ? 1000 : 500)
		)) {
			return res.status(400).json({ success: false, message: "Invalid conversation history." });
		}
		const data = await assistant(message.trim(), history.map(({ role, text }) => ({ role, text })));
		return res.status(200).json({
			success: true,
			message: "Harvest Assistant responded successfully",
			data,
		});
	} catch (error) {
		if (error instanceof AssistantError) {
			return res.status(error.status).json({ success: false, message: error.message });
		}
		// Do not expose provider responses, user prompts or credentials in errors.
		console.error("Harvest Assistant request failed");
		return res.status(500).json({
			success: false,
			message: "Unable to find harvests right now. Please try again.",
		});
	}
};

export { createHarvestController };
