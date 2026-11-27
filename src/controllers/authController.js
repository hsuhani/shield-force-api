
import {
    registerBouncer,
    loginBouncer,
    logoutBouncer,
    refreshUserTokens
} from "../services/authService.js";

import {
    sendRegistrationOTP,
    verifyRegistrationOTP
} from "../services/otpService.js";

import {
    sendPasswordResetOTP,
    resetUserPassword
} from "../services/passwordResetService.js";

import logger from "../utils/logger.js";

// ========================================
// REGISTER BOUNCER
// ========================================

export const register = async (req, res, next) => {
    try {
        const user = await registerBouncer(req.body);

        logger.info("Bouncer registration successful", {
            userId: user.id
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful. Verify your phone to activate your account.",
            data: user
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// SEND REGISTRATION OTP
// ========================================

export const sendOTP = async (req, res, next) => {
    try {
        const result = await sendRegistrationOTP(req.body.phone);

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// VERIFY REGISTRATION OTP
// ========================================

export const verifyOTP = async (req, res, next) => {
    try {
        const result = await verifyRegistrationOTP(
            req.body.phone,
            req.body.otp
        );

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// BOUNCER LOGIN
// ========================================

export const login = async (req, res, next) => {
    try {
        const result = await loginBouncer(req.body);

        // Save refresh token in an HttpOnly cookie
        res.cookie("shieldforce_refresh", result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                accessToken: result.accessToken,
                user: result.user
            }
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// REFRESH ACCESS TOKEN
// ========================================

export const refreshToken = async (req, res, next) => {
    try {
        const refreshTokenValue = req.cookies?.shieldforce_refresh;

        // Debug without exposing the actual token
        logger.info("Refresh request received", {
            cookieReceived: Boolean(refreshTokenValue)
        });

        const result = await refreshUserTokens(refreshTokenValue);

        // Replace the old refresh cookie
        res.cookie("shieldforce_refresh", result.refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully",
            data: {
                accessToken: result.accessToken
            }
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// BOUNCER LOGOUT
// ========================================

export const logout = async (req, res, next) => {
    try {
        await logoutBouncer(
            req.user._id,
            req.authSessionId
        );

        res.clearCookie("shieldforce_refresh", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth"
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// FORGOT PASSWORD
// ========================================

export const forgotPassword = async (req, res, next) => {
    try {
        const result = await sendPasswordResetOTP(req.body.phone);

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// RESET PASSWORD
// ========================================

export const resetPassword = async (req, res, next) => {
    try {
        const result = await resetUserPassword(req.body);

        res.clearCookie("shieldforce_refresh", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth"
        });

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};
