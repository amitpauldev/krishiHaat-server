const verifyOperator = (req, res, next) => {
	if (req.user?.role !== "operator") {
		return res.status(403).json({
			success: false,
			message: "Forbidden. Only operators can access this resource.",
		});
	}

	if (!req.user.isVerified) {
		return res.status(403).json({
			success: false,
			message: "Your operator account has not been verified yet.",
		});
	}

	next();
};

export default verifyOperator;
