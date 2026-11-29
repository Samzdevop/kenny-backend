"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRouter = void 0;
const express_1 = require("express");
const passport_1 = __importDefault(require("passport"));
const validateRequest_middleware_1 = require("../middlewares/validateRequest.middleware");
const errorHandler_middleware_1 = require("../middlewares/errorHandler.middleware");
const auth_schemas_1 = require("../schemas/auth.schemas");
const auth_controller_1 = require("@/contollers/auth.controller");
exports.authRouter = (0, express_1.Router)();
exports.authRouter.post('/admin/reg', (0, validateRequest_middleware_1.validateRequest)(auth_schemas_1.adminRegisterSchema), auth_controller_1.adminRegister);
exports.authRouter.post('/reg', (0, validateRequest_middleware_1.validateRequest)(auth_schemas_1.registerSchema), auth_controller_1.register);
exports.authRouter.post('/login', (0, validateRequest_middleware_1.validateRequest)(auth_schemas_1.loginSchema), auth_controller_1.login);
exports.authRouter.post('/logout', errorHandler_middleware_1.authenticateJWT, auth_controller_1.logout);
exports.authRouter.get('/google', (req, res, next) => {
    const role = req.query.role || 'USER';
    const validRoles = ['USER', 'MEDICAL_PERSONNEL'];
    if (!validRoles.includes(role)) {
        return res.status(400).json({
            success: false,
            message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
        });
    }
    passport_1.default.authenticate('google', {
        scope: ['profile', 'email'],
        state: role,
        session: false,
    })(req, res, next);
});
exports.authRouter.get('/google/callback', (req, res, next) => {
    passport_1.default.authenticate('google', { session: false, failureRedirect: '/api/v1/auth/failure' }, (err, data) => {
        if (err || !data) {
            console.error('Google Auth Error:', err?.message || 'No data');
            return res.redirect(`${process.env.FRONTEND_URL}/login?error=google_auth_failed`);
        }
        const { user, token } = data;
        // Redirect to frontend with token + serialized user
        const redirectUrl = `${process.env.FRONTEND_URL}/auth/callback` +
            `?token=${encodeURIComponent(token)}` +
            `&user=${encodeURIComponent(JSON.stringify(user))}`;
        return res.redirect(redirectUrl);
    })(req, res, next);
});
exports.authRouter.get('/google/callback/api', (req, res, next) => {
    passport_1.default.authenticate('google', { session: false, failureRedirect: '/api/v1/auth/failure' }, (err, data) => {
        if (err || !data) {
            return res.status(401).json({
                success: false,
                message: err?.message || 'Google authentication failed',
            });
        }
        const { user, token } = data;
        return res.json({
            success: true,
            message: 'Google login successful',
            data: { user, token },
        });
    })(req, res, next);
});
exports.authRouter.get('/failure', (_req, res) => {
    res.status(401).json({
        success: false,
        message: 'Google authentication failed',
    });
});
exports.authRouter.post('/resend', (0, validateRequest_middleware_1.validateRequest)(auth_schemas_1.requestVerificationSchema), auth_controller_1.requestVerificationCode);
exports.authRouter.put('/verify', (0, validateRequest_middleware_1.validateRequest)(auth_schemas_1.verifyAccountSchema), auth_controller_1.verifyAccount);
