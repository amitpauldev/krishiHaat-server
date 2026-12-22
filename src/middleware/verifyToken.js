import { jwtVerify, createRemoteJWKSet } from "jose";
import mongoose from "mongoose";

const authBaseUrl = process.env.BETTER_AUTH_URL?.replace(/\/$/, "");

if (!authBaseUrl) {
	throw new Error("BETTER_AUTH_URL is missing from environment variables");
}

// Better Auth's public keys endpoint
const JWKS = createRemoteJWKSet(new URL(`${authBaseUrl}/api/auth/jwks`));

const verifyToken = async (req, res, next) => {
	try {
		// 1. Get Authorization header
		const authHeader = req.headers.authorization;

		if (!authHeader || !authHeader.startsWith("Bearer ")) {
			return res.status(401).json({
				success: false,
				message: "Unauthorized. Please provide an access token.",
			});
		}

		// 2. Extract token
		const token = authHeader.split(" ")[1];

		if (!token) {
			return res.status(401).json({
				success: false,
				message: "Access token is missing",
			});
		}

		// 3. Verify JWT using Better Auth JWKS
		const { payload } = await jwtVerify(token, JWKS, {
			issuer: authBaseUrl,
			audience: authBaseUrl,
		});

		// 4. Get email from verified JWT payload
		const email = payload.email;

		if (!email) {
			return res.status(401).json({
				success: false,
				message: "Token does not contain a valid user email",
			});
		}

		// 5. Find user in Better Auth's user collection
		const usersCollection = mongoose.connection.collection("user");

		const user = await usersCollection.findOne({
			email: email,
		});

		if (!user) {
			return res.status(401).json({
				success: false,
				message: "User not found",
			});
		}

		// 6. Attach database user to request
		req.user = user;

		next();
	} catch (error) {
		console.error("Authentication Error:", error.message);

		return res.status(401).json({
			success: false,
			message: "Invalid or expired access token",
		});
	}
};

export default verifyToken;
