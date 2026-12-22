import mongoose from "mongoose";
import { env } from "./env.js";

// Reuse the connection across requests in the same serverless instance.
let cached = globalThis.mongoose;

if (!cached) {
	cached = globalThis.mongoose = {
		conn: null,
		promise: null,
	};
}

const connectDB = async () => {
	if (mongoose.connection.readyState === 1) {
		return mongoose.connection;
	}

	if (!cached.promise) {
		cached.promise = mongoose
			.connect(env.mongodbUri, {
				dbName: env.databaseName,
				serverSelectionTimeoutMS: 10000,
			})
			.then((connection) => {
				console.log(`MongoDB Connected: ${connection.connection.host}`);
				return connection;
			})
			.catch((error) => {
				cached.promise = null;
				throw error;
			});
	}

	cached.conn = await cached.promise;

	return cached.conn;
};

export default connectDB;
