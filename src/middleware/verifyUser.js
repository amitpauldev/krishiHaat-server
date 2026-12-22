const verifyUser = (req, res, next) => {
	if (req.user?.role !== "user") {
		return res.status(403).json({
			success: false,
			message: "Forbidden. Only buyers can access this resource.",
		});
	}

	next();
};

export default verifyUser;
