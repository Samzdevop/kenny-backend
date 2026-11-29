"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logout = exports.requestVerificationCode = exports.verifyAccount = exports.login = exports.googleAuthCallback = exports.register = exports.adminRegister = void 0;
const prisma_1 = __importDefault(require("../prisma"));
const generateToken_1 = __importDefault(require("../utils/generateToken"));
const argon2_1 = require("argon2");
const sendSuccessResponse_1 = require("../utils/sendSuccessResponse");
const NotFoundError_1 = require("../errors/NotFoundError");
const UnauthorizedError_1 = require("../errors/UnauthorizedError");
const generateVerificationCode_1 = require("../utils/generateVerificationCode");
const ForbiddenError_1 = require("../errors/ForbiddenError");
const mailTemplate_1 = require("../utils/mailTemplate");
const dateExpiration_1 = require("../utils/dateExpiration");
// import { sendGraphMail } from "../services/mail.services";
const logger_1 = __importDefault(require("../config/logger"));
// import { uploadToAzure, STORAGE_CONTAINERS } from "../config/upload";
const client_1 = require("@prisma/client");
const selects_1 = require("../prisma/selects");
const patientIds_util_1 = require("../utils/patientIds.util");
const adminRegister = async (req, res, next) => {
    try {
        const { email, fullName, password, phone, location } = req.body;
        const existingUser = await prisma_1.default.user.findUnique({ where: { email } });
        if (existingUser) {
            throw new ForbiddenError_1.ForbiddenError('User already registered!');
        }
        const hashedPassword = await (0, argon2_1.hash)(password);
        const verificationCode = (0, generateVerificationCode_1.generateVerificationCode)();
        await prisma_1.default.user.create({
            data: {
                email,
                password: hashedPassword,
                fullName,
                phone,
                // location,
                role: 'ADMIN',
                isVerified: false,
                verificationCode,
                verificationExpires: new Date(Date.now() + 30 * 60 * 1000)
            }
        });
        const html = await (0, mailTemplate_1.render)("verification", {
            fullName,
            verificationCode,
            currentYear: new Date().getFullYear(),
        });
        const mailOptions = {
            to: email,
            from: `"Property Ark" ${process.env.SENDER_EMAIL}`,
            subject: "Verify your Property Ark Account",
            text: `Your verification code is ${verificationCode}`,
            html,
        };
        // if (process.env.NODE_ENV !== "test") await sendGraphMail(mailOptions);
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, 'Admin account successfully created. Please check your email for verification code.', {}, 201);
    }
    catch (error) {
        next(error);
    }
};
exports.adminRegister = adminRegister;
const register = async (req, res, next) => {
    try {
        const { email, fullName, password, phone, role } = req.body;
        if (role !== 'USER' && role !== 'MEDICAL_PERSONNEL') {
            throw new ForbiddenError_1.ForbiddenError("Role must be 'USER' or 'MEDICAL_PERSONNEL'");
        }
        const existing = await prisma_1.default.user.findUnique({ where: { email } });
        if (existing)
            throw new ForbiddenError_1.ForbiddenError('User already registered!');
        const hashedPassword = await (0, argon2_1.hash)(password);
        const verificationCode = (0, generateVerificationCode_1.generateVerificationCode)();
        const user = await prisma_1.default.user.create({
            data: {
                email,
                password: hashedPassword,
                fullName,
                phone,
                role: role === 'MEDICAL_PERSONNEL' ? client_1.Role.MEDICAL_PERSONNEL : client_1.Role.USER,
                isVerified: false,
                verificationCode,
                verificationExpires: new Date(Date.now() + 30 * 60 * 1000),
                isProfileComplete: true, // they provided profile fields in registration
            },
        });
        if (role === 'USER') {
            const { patientId, accessCode } = await (0, patientIds_util_1.generateUniquePatientCredentials)();
            await prisma_1.default.patientProfile.create({
                data: {
                    userId: user.id,
                    patientId,
                    accessCode,
                    dateOfBirth: new Date(req.body.dateOfBirth),
                    gender: req.body.gender,
                    address: req.body.address,
                    maritalStatus: req.body.maritalStatus,
                    bloodGroup: req.body.bloodGroup ?? null,
                    allergies: req.body.allergies ?? [],
                    healthConditions: req.body.healthConditions ?? [],
                    recentMedicalTests: req.body.recentMedicalTests ?? [],
                    medications: req.body.medications ?? [],
                    weight: req.body.weight ?? null,
                    height: req.body.height ?? null,
                },
            });
        }
        else {
            await prisma_1.default.medicalPersonnelProfile.create({
                data: {
                    userId: user.id,
                    hospitalName: req.body.hospitalName,
                    dateOfIncorporation: new Date(req.body.dateOfIncorporation),
                    facilityType: req.body.facilityType,
                    hospitalAddress: req.body.hospitalAddress,
                    branches: req.body.branches ?? [],
                    workHours: req.body.workHours ?? {},
                    licenseNumber: req.body.licenseNumber ?? null,
                },
            });
        }
        // send verification email (reuse your existing template)
        try {
            const html = await (0, mailTemplate_1.render)('verification', {
                fullName,
                verificationCode,
                currentYear: new Date().getFullYear(),
            });
            const mailOptions = {
                to: email,
                from: `"HealthArk" ${process.env.SENDER_EMAIL}`,
                subject: 'Verify your HealthArk Account',
                text: `Your verification code is ${verificationCode}`,
                html,
            };
            // await sendGraphMail(mailOptions);
        }
        catch (emailError) {
            logger_1.default.error(`Failed to send verification email to ${email}:`, emailError);
        }
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, `${role === 'USER' ? 'Patient' : 'Medical personnel'} account created. Please check your email for verification code.`, {}, 201);
    }
    catch (error) {
        next(error);
    }
};
exports.register = register;
// export const staffRegister = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ): Promise<void> => {
//   try {
//     const { email, fullName, password, phone, location, employeeId, department } = req.body;
//     const user = req.user as any;
//     if (user.role !== Role.ADMIN) {
//       throw new ForbiddenError("Only admins can create staff accounts");
//     }
//     const existingUser = await prisma.user.findUnique({ where: { email } });
//     if (existingUser) {
//       throw new ForbiddenError("User already registered!");
//     }
//     const existingEmployeeId = await prisma.user.findFirst({
//       where: { employeeId }
//     });
//     if (existingEmployeeId) {
//       throw new ForbiddenError("Employee ID already exists!");
//     }
//     const hashedPassword = await hash(password);
//     const verificationCode = generateVerificationCode();
//     const newStaff = await prisma.user.create({
//       data: {
//         email,
//         password: hashedPassword,
//         fullName,
//         phone,
//         location,
//         role: 'STAFF',
//         employeeId,
//         department,
//         isVerified: true,
//         verificationCode,
//         verificationExpires: new Date(Date.now() + 30 * 60 * 1000)
//       }
//     });
//     // try {
//     //   await WelcomeService.sendWelcomeNotification(newStaff.id, newStaff.role);
//     // } catch (error) {
//     //   Logger.error(`Failed to send welcome notification to ${email}:`, error);
//     // }
//     try {
//       const html = await render("verification", {
//         fullName,
//         verificationCode,
//         currentYear: new Date().getFullYear(),
//       });
//       const mailOptions: MailInterface = {
//         to: email,
//         from: `"Property Ark" ${process.env.SENDER_EMAIL}`,
//         subject: "Verify your Staff Account",
//         text: `Your verification code is ${verificationCode}`,
//         html,
//       };
//       // await sendGraphMail(mailOptions);
//       Logger.info(`Verification email sent to ${email}`);
//     } catch (emailError) {
//       Logger.error(`Failed to send verification email to ${email}:`, emailError);
//     }
//     sendSuccessResponse(
//       res,
//       "Staff account created successfully. Please check your email for verification code.",
//       {},
//       201
//     );
//   } catch (error) {
//     next(error);
//   }
// };
const googleAuthCallback = async (req, res, next) => {
    try {
        const { user, token } = req.user;
        await prisma_1.default.activityLog.create({
            data: {
                userId: user.id,
                action: 'GOOGLE_LOGIN',
                entityType: 'USER',
                entityId: user.id,
                ipAddress: req.ip,
                userAgent: req.get('user-agent')
            }
        });
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, "Google login successful", {
            user,
            token,
            isNewUser: false
        });
    }
    catch (error) {
        next(error);
    }
};
exports.googleAuthCallback = googleAuthCallback;
/**
 * Handle Google auth redirect from frontend
 * This endpoint receives the token and user data from the callback
 */
// export const googleAuthRedirect = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ): Promise<void> => {
//   try {
//     const { token, user } = req.query;
//     if (!token || !user) {
//       throw new BadRequestError("Missing token or user data");
//     }
//     const userData = JSON.parse(user as string);
//     sendSuccessResponse(res, "Google authentication successful", {
//       token,
//       user: userData
//     });
//   } catch (error) {
//     next(error);
//   }
// };
const login = async (req, res, next) => {
    const { email, password } = req.body;
    try {
        const user = await prisma_1.default.user.findFirst({ where: { email } });
        if (!user)
            throw new NotFoundError_1.NotFoundError("User not found");
        const isPasswordValid = await (0, argon2_1.verify)(user.password || "$passwordless", password);
        if (!isPasswordValid)
            throw new UnauthorizedError_1.UnauthorizedError("Invalid credentials");
        if (user.isDeleted) {
            throw new UnauthorizedError_1.UnauthorizedError("Account no longer exists");
        }
        if (!user.isVerified)
            throw new UnauthorizedError_1.UnauthorizedError("Account not verified! Please verify your email.");
        if (user.isSuspended) {
            throw new UnauthorizedError_1.UnauthorizedError("Account suspended! Please contact support.");
        }
        ;
        const userData = await prisma_1.default.user.findUnique({
            where: { id: user.id },
            select: selects_1.userSelect
        });
        const token = (0, generateToken_1.default)({
            id: user.id,
        });
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, "Login successful", { token, user: userData });
    }
    catch (error) {
        next(error);
    }
};
exports.login = login;
const verifyAccount = async (req, res, next) => {
    const { email, verificationCode } = req.body;
    try {
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user)
            throw new NotFoundError_1.NotFoundError("User not found");
        if (verificationCode !== user.verificationCode) {
            throw new UnauthorizedError_1.UnauthorizedError("Invalid or expired verification code");
        }
        if ((0, dateExpiration_1.compareDates)(user.verificationExpires || new Date(), new Date(), "before")) {
            throw new UnauthorizedError_1.UnauthorizedError("Invalid or expired verification code");
        }
        await prisma_1.default.user.update({
            where: { email },
            data: {
                isVerified: true,
                verificationCode: null,
                verificationExpires: null,
            },
        });
        // try {
        //   await WelcomeService.sendWelcomeNotification(user.id, user.role);
        //   Logger.info(`Welcome notification sent to newly verified user: ${email}`);
        // } catch (error) {
        //   Logger.error(`Failed to send welcome notification to ${email}:`, error);
        // }
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, "Account verification successful");
    }
    catch (error) {
        next(error);
    }
};
exports.verifyAccount = verifyAccount;
const requestVerificationCode = async (req, res, next) => {
    const { email } = req.body;
    try {
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user)
            throw new NotFoundError_1.NotFoundError("User not found");
        const verificationCode = (0, generateVerificationCode_1.generateVerificationCode)().toString();
        await prisma_1.default.user.update({
            where: { email },
            data: {
                verificationCode,
                verificationExpires: new Date(Date.now() + 30 * 60 * 1000),
            },
        });
        const html = await (0, mailTemplate_1.render)("resend", {
            fullName: user.fullName,
            verificationCode,
            currentYear: new Date().getFullYear(),
        });
        const mailOptions = {
            to: email,
            from: `"Property Ark" ${process.env.SENDER_EMAIL}`,
            subject: "Account Verification Code",
            text: `Your verification code is ${verificationCode}`,
            html,
        };
        // if (process.env.NODE_ENV !== "test") await sendGraphMail(mailOptions);
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, "Verification code successfully sent");
    }
    catch (error) {
        next(error);
    }
};
exports.requestVerificationCode = requestVerificationCode;
// export const forgotPassword = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ): Promise<void> => {
//     try {
//         const { email } = req.body;
//         await PasswordResetService.requestPasswordReset(email);
//         sendSuccessResponse(
//         res,
//         "If the email address is associated with an account, password reset instructions have been sent.",
//         {},
//         200
//         );
//     } catch (error) {
//         next(error);
//     }
// };
// export const resetPassword = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ): Promise<void> => {
//   try {
//     const { email, token, password } = req.body;
//     await PasswordResetService.resetPassword(email, token, password);
//     sendSuccessResponse(res, "Password has been reset successfully. Please log in with your new password.");
//   } catch (error) {
//     next(error);
//   }
// };
const logout = async (req, res, next) => {
    try {
        const userId = req.user?.id;
        if (userId) {
            await prisma_1.default.activityLog.create({
                data: {
                    userId,
                    action: 'LOGOUT',
                    entityType: 'USER',
                    entityId: userId,
                    ipAddress: req.ip,
                    userAgent: req.get('user-agent')
                }
            });
        }
        (0, sendSuccessResponse_1.sendSuccessResponse)(res, "Logged out successfully");
    }
    catch (error) {
        next(error);
    }
};
exports.logout = logout;
