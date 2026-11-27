
import express from "express";

import {
    register,
    sendOTP,
    verifyOTP,
    login,
    logout,
    forgotPassword,
    resetPassword,
    refreshToken
} from "../controllers/authController.js";

import {
    registerSchema,
    sendOTPSchema,
    verifyOTPSchema,
    validateRequest,
    loginSchema,
    forgotPasswordSchema,
    resetPasswordSchema
} from "../middleware/validateRequest.js";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

// Registration
router.post("/register", validateRequest(registerSchema), register);

// OTP verification
router.post("/send-otp", validateRequest(sendOTPSchema), sendOTP);
router.post("/verify-otp", validateRequest(verifyOTPSchema), verifyOTP);

// Login
router.post("/login", validateRequest(loginSchema), login);

// Current authenticated user
router.get("/me", authMiddleware, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authenticated user fetched successfully",
        data: {
            id: req.user._id,
            fullName: req.user.fullName,
            email: req.user.email,
            phone: req.user.phone,
            role: req.user.role
        }
    });
});

// Bouncer-only test route
router.get(
    "/bouncer-only",
    authMiddleware,
    allowRoles("BOUNCER"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome Bouncer!"
        });
    }
);

// Logout
router.post("/logout", authMiddleware, logout);

// Forgot password
router.post(
    "/forgot-password",
    validateRequest(forgotPasswordSchema),
    forgotPassword
);

// Reset password
router.post(
    "/reset-password",
    validateRequest(resetPasswordSchema),
    resetPassword
);

// Refresh access token
router.post("/refresh", refreshToken);

export default router;
