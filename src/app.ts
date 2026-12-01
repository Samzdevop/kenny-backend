import express, { Response, Request } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import session from 'express-session'; 
import Logger from './config/logger';
import { authRouter } from './routes/auth.routes';
import { notFoundHandler } from './middlewares/notFoundRoute.middleware';
import { errorHandler } from './middlewares/errorHandler.middleware';
import passport from 'passport';
import './config/passport';
import { UPLOADS_PATH } from './config/upload';
import { patientRouter } from './routes/patient.routes';
import { medicalPersonnelRouter } from './routes/medicalPersonnel.routes';
import { availabilityRouter } from './routes/availability.routes';
import { appointmentRouter } from './routes/appointment.routes';
import { prescriptionRouter } from './routes/prescription.routes';

export const app = express();

// const isProduction = process.env.NODE_ENV === 'production';

// app.use(
//   session({
//     secret: process.env.SESSION_SECRET!,
//     resave: false,
//     saveUninitialized: false,
//     cookie: {
//       secure: isProduction, // HTTPS only in production
//       httpOnly: true,
//       maxAge: 24 * 60 * 60 * 1000,
//       sameSite: isProduction ? 'strict' : 'lax',
//       domain: isProduction ? '.yourdomain.com' : undefined,
//     },
//     name: isProduction ? '__Host-propertyark.sid' : 'propertyark.sid',
//   })
// );

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'your-session-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      maxAge: 1 * 60 * 60 * 1000, 
	  sameSite: 'lax',
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(helmet());

const allowedOrigins = [
	'http://localhost:3000',
	'http://localhost:5173',
	'https://propertyark.vercel.app',
	'https://www.propertyark.ng',
]
app.use(cors({
	origin: function (origin, callback ) {
		if (!origin) return callback(null, true);
		if (allowedOrigins.indexOf(origin) === -1) {
			const msg = 'The CORS policy for this site does not allow access from the specified Origin.';
			return callback(new Error(msg), false);
		}
		return callback(null, true);
	},
	credentials: true, 
	methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
	allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));
app.use(express.json());

morgan('tiny');
const stream = {
	write: (text: string) => {
		Logger.info(text);
	},
};

app.use(
	morgan(':method :url :status :response-time ms - :res[content-length]', {
		stream,
	})
);

app.get('/', (_req: Request, res: Response) => {
	res.json({ success: true, message: 'PropertyArk API is working just fine!' });
});

app.use("/uploads", express.static(UPLOADS_PATH));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/patients', patientRouter);
app.use('/api/v1/medical-personnel', medicalPersonnelRouter);
app.use('/api/v1/availability', availabilityRouter);
app.use('/api/v1/appointments', appointmentRouter);
app.use('/api/v1/prescriptions', prescriptionRouter);


app.use(notFoundHandler);
app.use(errorHandler);