
import axios from "axios";
import User from "../models/userModel.js";
import PasswordReset from "../models/passwordResetModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import logger from "../utils/logger.js";

const API_URL = `https://2factor.in/API/V1/${process.env.TWO_FACTOR_API_KEY}`;

export const sendPasswordResetOTP = async (phone) => {
    // Always return a generic response to avoid revealing accounts
    const genericResponse = {
        message: "If the account exists, a password reset OTP will be sent."
    };

    const user = await User.findOne({
        phone,
        isPhoneVerified: true,
        isActive: true
    });

    if (!user) {
        return genericResponse;
    }

    const existingSession = await PasswordReset.findOne({ phone });

    if (
        existingSession &&
        Date.now() - existingSession.lastSentAt.getTime() < 60 * 1000
    ) {
        const error = new Error("Please wait before requesting another OTP");
        error.statusCode = 429;
        throw error;
    }

    const response = await axios.get(
        `${API_URL}/SMS/${phone}/AUTOGEN`,
        { timeout: 15000 }
    );

    if (response.data?.Status !== "Success") {
        logger.error("Password reset OTP provider failed");
        const error = new Error("Unable to send OTP. Please try again later.");
        error.statusCode = 502;
        throw error;
    }

    await PasswordReset.findOneAndUpdate(
        { phone },
        {
            $set: {
                sessionId: response.data.Details,
                attempts: 0,
                lastSentAt: new Date(),
                expiresAt: new Date(Date.now() + 5 * 60 * 1000)
            }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return genericResponse;
};

export const resetUserPassword = async ({ phone, otp, newPassword }) => {
    const resetSession = await PasswordReset.findOne({ phone }).select(
        "+sessionId"
    );

    if (!resetSession || resetSession.expiresAt <= new Date()) {
        const error = new Error("OTP expired or invalid. Request a new OTP.");
        error.statusCode = 400;
        throw error;
    }

    if (resetSession.attempts >= 5) {
        await PasswordReset.deleteOne({ _id: resetSession._id });

        const error = new Error("Too many incorrect OTP attempts. Request a new OTP.");
        error.statusCode = 429;
        throw error;
    }

    // Count every verification attempt
    resetSession.attempts += 1;
    await resetSession.save();

    const response = await axios.get(
        `${API_URL}/SMS/VERIFY/${resetSession.sessionId}/${encodeURIComponent(otp)}`,
        { timeout: 15000 }
    );

    if (response.data?.Status !== "Success") {
        const error = new Error("Invalid OTP");
        error.statusCode = 400;
        throw error;
    }

    const user = await User.findOne({
        phone,
        isPhoneVerified: true,
        isActive: true
    });

    if (!user) {
        await PasswordReset.deleteOne({ _id: resetSession._id });

        const error = new Error("Account not found");
        error.statusCode = 404;
        throw error;
    }

    // The User model's pre-save hook hashes the new password
    user.password = newPassword;
    await user.save();

    // Invalidate all existing login sessions
    await RefreshSession.updateMany(
        { user: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
    );

    await PasswordReset.deleteOne({ _id: resetSession._id });

    return {
        message: "Password reset successful. Please log in again."
    };
};
