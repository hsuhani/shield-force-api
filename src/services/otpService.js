import axios from "axios";
import OtpSession from "../models/otpSessionModel.js";
import User from "../models/userModel.js";
import logger from "../utils/logger.js";

const API_URL = `https://2factor.in/API/V1/${process.env.TWO_FACTOR_API_KEY}`;

export const sendRegistrationOTP = async (phone) => {
    const user = await User.findOne({ phone });

    if (!user) {
        const error = new Error("Bouncer account not found. Register first.");
        error.statusCode = 404;
        throw error;
    }

    if (user.isPhoneVerified) {
        const error = new Error("Phone number is already verified.");
        error.statusCode = 400;
        throw error;
    }

    const existingSession = await OtpSession.findOne({ phone });

    if (existingSession) {
        const error = new Error("An OTP was already sent. Please wait 60 seconds.");
        error.statusCode = 429;
        throw error;
    }

    try {
        const response = await axios.get(
            `${API_URL}/SMS/${phone}/AUTOGEN`,
            { timeout: 15000 }
        );

        if (response.data?.Status !== "Success") {
            throw new Error("OTP provider rejected the request");
        }

        await OtpSession.create({
            phone,
            sessionId: response.data.Details,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000)
        });

        return {
            message: "OTP sent successfully",
            expiresIn: 600
        };

    } catch (error) {
        logger.error("OTP sending failed", {
            message: error.message
        });

        if (error.statusCode) throw error;

        const deliveryError = new Error("Unable to send OTP. Please try again.");
        deliveryError.statusCode = 502;
        throw deliveryError;
    }
};

export const verifyRegistrationOTP = async (phone, otp) => {
    const session = await OtpSession
        .findOne({ phone })
        .select("+sessionId");

    if (!session || session.expiresAt <= new Date()) {
        await OtpSession.deleteOne({ phone });

        const error = new Error("OTP expired or not found. Request a new OTP.");
        error.statusCode = 400;
        throw error;
    }

    try {
        const response = await axios.get(
            `${API_URL}/SMS/VERIFY/${session.sessionId}/${encodeURIComponent(otp)}`,
            { timeout: 15000 }
        );

        if (response.data?.Status !== "Success") {
            const error = new Error("Invalid OTP");
            error.statusCode = 400;
            throw error;
        }

        const user = await User.findOneAndUpdate(
            { phone, isPhoneVerified: false },
            { isPhoneVerified: true },
            { new: true }
        );

        if (!user) {
            const error = new Error("Bouncer account not found or already verified.");
            error.statusCode = 404;
            throw error;
        }

        await OtpSession.deleteOne({ _id: session._id });

        logger.info("Bouncer phone verified", { userId: user._id });

        return { message: "Phone number verified successfully" };

    } catch (error) {
        if (error.statusCode) throw error;

        logger.error("OTP verification provider error", {
            message: error.message
        });

        const verificationError = new Error("OTP verification service unavailable.");
        verificationError.statusCode = 502;
        throw verificationError;
    }
};