import { config } from './config';
import { app } from './app';
import Logger from './config/logger';
import { SocketService } from './services/socket.service';
import { AppointmentReminderJob } from './jobs/appointmentReminder.job';
import prisma from './prisma';

const PORT = config.PORT;
let server: ReturnType<typeof app.listen> | null = null;
let shuttingDown = false;

/* ------------------------------------------------------------------ */
/* Graceful shutdown                                                  */
/* ------------------------------------------------------------------ */

const gracefulShutdown = async (signal: string): Promise<void> => {
  if (shuttingDown) {
    Logger.warn(`${signal} received but shutdown already in progress`);
    return;
  }
  shuttingDown = true;

  Logger.info(`${signal} received. Starting graceful shutdown...`);

  // Hard kill if we don't finish in 30s
  const forceTimeout = setTimeout(() => {
    Logger.error('Graceful shutdown timeout. Forcefully terminating.');
    process.exit(1);
  }, 30_000);
  forceTimeout.unref();

  try {
    // 1. Stop accepting new work
    AppointmentReminderJob.stop();
    Logger.info('Cron jobs stopped');

    // 2. Stop accepting new HTTP connections and let in-flight finish
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err?: Error) => {
          if (err) return reject(err);
          Logger.info('HTTP server closed');
          resolve();
        });

        // Node 18.2+: give idle keep-alives a nudge to close
        // so server.close() can complete promptly.
        (server as any).closeIdleConnections?.();
      });
    }

    // 3. Close Socket.IO (its own connections finish their goodbye handshake)
    try {
      await SocketService.close();
    } catch (err) {
      // Socket might not have been initialized — non-fatal
    }

    // 4. Disconnect Prisma so the pool drains cleanly
    try {
      await prisma.$disconnect();
      Logger.info('Prisma disconnected');
    } catch (err) {
      Logger.warn('Prisma disconnect failed', err);
    }

    clearTimeout(forceTimeout);
    Logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    Logger.error('Error during graceful shutdown', error);
    clearTimeout(forceTimeout);
    process.exit(1);
  }
};

/* ------------------------------------------------------------------ */
/* Boot                                                               */
/* ------------------------------------------------------------------ */

server = app.listen(PORT, () => {
  Logger.info(`Server is running on port ${PORT}`);
  AppointmentReminderJob.start();
});

// Initialize Socket.IO immediately after listen — synchronous, so it's
// ready before any notification-emitting request can be served.
SocketService.initialize(server);
Logger.info('Socket.IO initialized');

/* ------------------------------------------------------------------ */
/* Signals & safety nets                                              */
/* ------------------------------------------------------------------ */

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error: Error) => {
  Logger.error('Uncaught Exception:', error);
  gracefulShutdown('UNCAUGHT_EXCEPTION').catch(() => process.exit(1));
});

process.on('unhandledRejection', (reason: any) => {
  Logger.error('Unhandled Rejection:', reason);
  gracefulShutdown('UNHANDLED_REJECTION').catch(() => process.exit(1));
});
















// import { config } from './config';
// import { app } from './app';
// import Logger from './config/logger';
// import { AppointmentReminderJob } from './jobs/appointmentReminder.job';


// const PORT = config.PORT;
// let server: any = null;

// // const gracefulShutdown = async (signal: string): Promise<void> => {
// //   Logger.info(`${signal} received. Starting graceful shutdown...`);

// //   const forceShutdownTimeout = setTimeout(() => {
// //     Logger.error('Graceful shutdown timeout. Forcefully terminating...');
// //     process.exit(1);
// //   }, 30000);

// //   try {
// //     // Close HTTP server
// //     if (server) {
// //       await new Promise<void>((resolve, reject) => {
// //         server.close((err: Error | undefined) => {
// //           if (err) reject(err);
// //           else {
// //             Logger.info('HTTP server closed');
// //             resolve();
// //           }
// //         });
// //       });
// //     }

// //     // Close Socket.IO
// //     try {
// //       SocketService.getIO().close();
// //       Logger.info('Socket.IO server closed');
// //     } catch (error) {
// //       // Socket might not be initialized
// //     }

// //     // Close PDF browser
// //     try {
// //       await pdfGenerator.closeBrowser();
// //       Logger.info('PDF browser closed');
// //     } catch (error) {
// //       // PDF browser might not be initialized
// //     }

// //     clearTimeout(forceShutdownTimeout);
// //     Logger.info('Graceful shutdown completed');
// //     process.exit(0);
// //   } catch (error) {
// //     Logger.error('Error during graceful shutdown:', error);
// //     clearTimeout(forceShutdownTimeout);
// //     process.exit(1);
// //   }
// // };

// server = app.listen(PORT, () => {
//   console.log(`Server is running on port ${PORT}`);
//   AppointmentReminderJob.start();
// });




// // process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
// // process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// // process.on('uncaughtException', (error: Error) => {
// //   console.error('Uncaught Exception:', error);
// //   Logger.error('Uncaught Exception:', error);
// //   gracefulShutdown('UNCAUGHT_EXCEPTION');
// // });

// // process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
// //   console.error('Unhandled Rejection at:', promise, 'reason:', reason);
// //   Logger.error('Unhandled Rejection:', reason);
// //   gracefulShutdown('UNHANDLED_REJECTION');
// // });




// // import { app } from './app';
// // import { config } from './config';

// // let server: any = null;

// // const PORT = config.PORT;


// // server = app.listen(PORT, () => {
// //   console.log(`Server running on port ${PORT}`);
// // });
