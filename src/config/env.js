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
	clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:3000",
	mongodbUri: required("MONGODB_URI"),
	databaseName: required("DB_NAME"),

	// betterAuthUrl: required("BETTER_AUTH_URL"), // This is the base URL of your Better Auth instance, same as clientOrigin.
};
