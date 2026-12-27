import "dotenv/config";

const required = (name) => {
	const value = process.env[name];

	if (!value) {
		throw new Error(`Missing required environment variable: ${name}`);
	}

	const refinedValue = value.replace(/\/$/, ""); // Remove trailing slash if present

	return refinedValue;
};

export const env = {
	nodeEnv: process.env.NODE_ENV || "development",
	port: Number(process.env.PORT || 5000),
	clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
	mongodbUri: required("MONGODB_URI"),
	databaseName: required("DB_NAME"),

	serverUrl: process.env.SERVER_URL || "http://localhost:5000",

	SSLCOMMERZ_STORE_ID: process.env.SSLCOMMERZ_STORE_ID,
	SSLCOMMERZ_STORE_PASSWORD: process.env.SSLCOMMERZ_STORE_PASSWORD,
	SSLCOMMERZ_IS_SANDBOX: process.env.SSLCOMMERZ_IS_SANDBOX,

	GEMINI_API_KEY: process.env.GEMINI_API_KEY,
	GEMINI_MODEL: process.env.GEMINI_MODEL,
};
