import mongoose from "mongoose";

const otpSessionSchema = new mongoose.Schema({
    phone: {
        type: String,
        required: true,
        unique: true
    },

    sessionId: {
        type: String,
        required: true,
        select: false
    },

    expiresAt: {
        type: Date,
        required: true,
        index: { expires: 0 }
    }
}, { timestamps: true });

const OtpSession = mongoose.model("OtpSession", otpSessionSchema);

export default OtpSession;