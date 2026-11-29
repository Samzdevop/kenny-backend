"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const passport_1 = __importDefault(require("passport"));
const passport_jwt_1 = require("passport-jwt");
const passport_google_oauth20_1 = require("passport-google-oauth20");
const prisma_1 = __importDefault(require("../prisma"));
const generateToken_1 = __importDefault(require("../utils/generateToken"));
const logger_1 = __importDefault(require("./logger"));
const client_1 = require("@prisma/client");
const dotenv_1 = __importDefault(require("dotenv"));
const selects_1 = require("../prisma/selects");
dotenv_1.default.config();
passport_1.default.use(new passport_jwt_1.Strategy({
    jwtFromRequest: passport_jwt_1.ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET,
}, async (jwtPayload, done) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id: jwtPayload.id },
        });
        if (!user)
            return done(null, false);
        return done(null, user);
    }
    catch (err) {
        return done(err, false);
    }
}));
passport_1.default.serializeUser((user, done) => {
    done(null, user.id);
});
passport_1.default.deserializeUser(async (id, done) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id },
            select: selects_1.userSelect
        });
        done(null, user);
    }
    catch (error) {
        done(error, null);
    }
});
passport_1.default.use(new passport_google_oauth20_1.Strategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK,
    passReqToCallback: true,
}, async (req, _accessToken, _refreshToken, profile, done) => {
    try {
        // Read role from state param (state is forwarded through passport)
        const stateRole = req.query.state || req.query.role || 'USER';
        if (!['USER', 'MEDICAL_PERSONNEL'].includes(stateRole)) {
            return done(new Error('Invalid role selected'), false);
        }
        const email = profile.emails?.[0]?.value;
        if (!email)
            return done(new Error('No email found in Google profile'), false);
        let user = await prisma_1.default.user.findFirst({
            where: { OR: [{ email }, { googleId: profile.id }] },
        });
        if (user) {
            if (!user.googleId) {
                user = await prisma_1.default.user.update({
                    where: { id: user.id },
                    data: { googleId: profile.id },
                });
            }
            if (user.isSuspended)
                return done(new Error('Account suspended'), false);
        }
        else {
            // New Google user — create user shell, DO NOT create profile
            user = await prisma_1.default.user.create({
                data: {
                    googleId: profile.id,
                    email,
                    fullName: profile.displayName || profile.name?.givenName || 'Google User',
                    avatar: profile.photos?.[0]?.value || null,
                    role: stateRole === 'MEDICAL_PERSONNEL' ? client_1.Role.MEDICAL_PERSONNEL : client_1.Role.USER,
                    isVerified: true,
                    password: null,
                    isProfileComplete: false, // frontend must complete profile next
                },
            });
            logger_1.default.info(`New Google user created: ${email} role=${stateRole}`);
        }
        const token = (0, generateToken_1.default)({ id: user.id, email: user.email });
        return done(null, {
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                avatar: user.avatar,
                isVerified: user.isVerified,
                isProfileComplete: user.isProfileComplete,
                googleId: user.googleId,
                createdAt: user.createdAt,
            },
            token,
        });
    }
    catch (error) {
        logger_1.default.error('Google authentication error:', error);
        return done(error, false);
    }
}));
// passport.use(
// 	new GoogleStrategy(
// 		{
// 			clientID: process.env.GOOGLE_CLIENT_ID!,
// 			clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
// 			callbackURL: process.env.GOOGLE_CALLBACK!,
// 		},
// 		async (_accessToken, _refreshToken, profile, done) => {
// 			console.log(profile);
// 			try {
// 				const userObj = {
// 					googleId: profile.id,
// 					email: profile.emails![0].value,
// 					fullName: profile.displayName,
// 				};
// 				let userExist = await prisma.user.findFirst({
// 					where: { OR: [{ email: userObj.email }, { googleId: profile.id }] },
// 				});
// 				let user;
// 				let id: string = userExist?.id || '';
// 				// Don't persist existing users in the database
// 				if (!userExist) {
// 					user = await prisma.user.create({
// 						data: userObj,
// 					});
// 					id = user.id;
// 				} else {
// 					user = userExist;
// 				}
// 				const token = generateToken({ email: userObj.email, id });
// 				return done(null, { user, token });
// 			} catch (err) {
// 				return done(err, false);
// 			}
// 		}
// 	)
// );
exports.default = passport_1.default;
