import logger from "../utils/logger.js";

const errorHandler = (err, req, res, next) => {
    logger.error(err.message);

    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500
            ? "Internal server error"
            : err.message
    });
};

export default errorHandler;