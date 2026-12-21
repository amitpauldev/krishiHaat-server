import mongoose from "mongoose";
import { env } from "./env";

const connectDB = async () => {
	try {
		const connection = await mongoose.connect(env.mongodbUri);

		console.log(`MongoDB Connected: ${connection.connection.host}`);
	} catch (error) {
		console.error("MongoDB Connection Failed:", error.message);
		process.exit(1);
	}
};

export default connectDB;
