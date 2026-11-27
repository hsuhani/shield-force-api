
import { z } from "zod";

export const registerSchema = z.object({
    fullName: z.string().trim().min(2).max(80),

    email: z.string()
        .email()
        .transform(value => value.toLowerCase()),

    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),

    password: z.string().min(8).max(72),

    dateOfBirth: z.string().regex(
        /^\d{4}-\d{2}-\d{2}$/,
        "Date must be in YYYY-MM-DD format"
    )
});

export const sendOTPSchema = z.object({
    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
});

export const verifyOTPSchema = z.object({
    phone: z.string()
        .regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),

    otp: z.string()
        .regex(/^\d{6}$/, "OTP must contain 6 digits")
});

export const loginSchema = z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
    password: z.string().min(8).max(72)
});


export const validateRequest = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: result.error.issues.map(issue => ({
                field: issue.path.join("."),
                message: issue.message
            }))
        });
    }

    req.body = result.data;
    next();
};

export const forgotPasswordSchema = z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
});

export const resetPasswordSchema = z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
    otp: z.string().regex(/^\d{6}$/, "OTP must contain 6 digits"),
    newPassword: z.string().min(8).max(72)
});
