
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";

import requestLogger from "./middleware/requestLogger.js";
import logger from "./utils/logger.js";
import authRoutes from "./routes/authRoutes.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// Debug incoming requests
app.use((req, res, next) => {
    console.log("INCOMING REQUEST:", req.method, req.originalUrl);
    next();
});

// Security
app.use(helmet());

app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}));

// Request parsing
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Logging
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

app.use("/api", limiter);

// Routes
app.use("/api/auth", authRoutes);

// Health check
app.get("/", (req, res) => {
    logger.info("Health check successful");

    res.status(200).json({
        success: true,
        message: "ShieldForce Backend is running!"
    });
});

// Error handler must be last
app.use(errorHandler);

export default app;
