import { Router } from 'express';
import passport from 'passport';



import { validateRequest } from '../middlewares/validateRequest.middleware';
import { authenticateJWT } from '../middlewares/errorHandler.middleware';
import { requireRoles } from '../middlewares/roleCheck.middleware';

import {
  adminRegisterSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  requestVerificationSchema,
  resetPasswordSchema,
  staffRegisterSchema,
  verifyAccountSchema,
} from '../schemas/auth.schemas';
import { adminRegister, forgotPassword, login, logout, register, requestVerificationCode, resetPassword, staffRegister, verifyAccount } from '@/contollers/auth.controller';

export const authRouter = Router();

authRouter.post(
  '/admin/reg',
  validateRequest(adminRegisterSchema),
  adminRegister,
);

authRouter.post(
  '/reg',
  validateRequest(registerSchema),
  register,
);

authRouter.post(
  '/reg/staff',
  authenticateJWT,
  requireRoles(['ADMIN']),
  validateRequest(staffRegisterSchema),
  staffRegister,
);

authRouter.post(
  '/login',
  validateRequest(loginSchema),
  login,
);

authRouter.post(
  '/logout',
  authenticateJWT,
  logout,
);

authRouter.get('/google', (req, res, next) => {
  const role = (req.query.role as string) || 'USER';
  const validRoles = ['USER', 'MEDICAL_PERSONNEL'];

  if (!validRoles.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
    });
  }

  passport.authenticate('google', {
    scope: ['profile', 'email'],
    state: role,
    session: false,
  })(req, res, next);
});


authRouter.get('/google/callback', (req, res, next) => {
  passport.authenticate(
    'google',
    { session: false, failureRedirect: '/api/v1/auth/failure' },
    (err: any, data: any) => {
      if (err || !data) {
        console.error('Google Auth Error:', err?.message || 'No data');
        return res.redirect(
          `${process.env.FRONTEND_URL}/login?error=google_auth_failed`,
        );
      }

      const { user, token } = data;

      // Redirect to frontend with token + serialized user
      const redirectUrl =
        `${process.env.FRONTEND_URL}/auth/callback` +
        `?token=${encodeURIComponent(token)}` +
        `&user=${encodeURIComponent(JSON.stringify(user))}`;

      return res.redirect(redirectUrl);
    },
  )(req, res, next);
});

authRouter.get('/google/callback/api', (req, res, next) => {
  passport.authenticate(
    'google',
    { session: false, failureRedirect: '/api/v1/auth/failure' },
    (err: any, data: any) => {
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
    },
  )(req, res, next);
});

authRouter.get('/failure', (_req, res) => {
  res.status(401).json({
    success: false,
    message: 'Google authentication failed',
  });
});

authRouter.post(
  '/resend',
  validateRequest(requestVerificationSchema),
  requestVerificationCode,
);

authRouter.put(
  '/verify',
  validateRequest(verifyAccountSchema),
  verifyAccount,
);


authRouter.post(
  '/forgot-password',
  validateRequest(forgotPasswordSchema),
  forgotPassword,
);

authRouter.put(
  '/reset-password',
  validateRequest(resetPasswordSchema),
  resetPassword,
);