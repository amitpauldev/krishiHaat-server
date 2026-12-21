import app from "./app.js";
import connectDB from "./config/db.js";
import { env } from "./config/env.js";

const startServer = async () => {
	try {
		await connectDB();

		app.listen(env.port, () => {
			console.log(`KrishiHaat Server running on port ${env.port}`);
		});
	} catch (error) {
		console.error("Server Startup Failed:", error.message);
		process.exit(1);
	}
};

startServer();
