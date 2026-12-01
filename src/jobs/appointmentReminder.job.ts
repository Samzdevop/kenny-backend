import cron, { ScheduledTask } from 'node-cron';
import prisma from '../prisma';
import { notify } from '../utils/notification.util';
import Logger from '../config/logger';

const WINDOWS = [
  { minutes: 15, key: 'reminder15Sent' },
  { minutes: 5, key: 'reminder5Sent' },
];

let task: ScheduledTask | null = null;

export const AppointmentReminderJob = {
  start(): void {
    if (task) {
      Logger.warn('AppointmentReminderJob already started');
      return;
    }

    task = cron.schedule('* * * * *', async () => {
      try {
        for (const w of WINDOWS) {
          const from = new Date(Date.now() + w.minutes * 60 * 1000);
          const to = new Date(from.getTime() + 60 * 1000);

          const appts = await prisma.appointment.findMany({
            where: {
              status: 'ACCEPTED',
              scheduledStart: { gte: from, lt: to },
            },
            include: {
              patient: { select: { id: true, fullName: true } },
              medicalPersonnel: { select: { id: true, fullName: true } },
            },
          });

          for (const a of appts) {
            for (const userId of [a.patientId, a.medicalPersonnelId]) {
              const dedupeKey = `${w.key}:${a.id}`;
              const seen = await prisma.notification.findFirst({
                where: {
                  userId,
                  data: { path: ['dedupeKey'], equals: dedupeKey },
                },
              });
              if (seen) continue;

              await notify({
                userId,
                type: 'APPOINTMENT_REMINDER',
                title: `Consultation in ${w.minutes} min`,
                message: `Your appointment starts in ${w.minutes} minutes. Open the app to join.`,
                data: { appointmentId: a.id, dedupeKey },
                priority: 'HIGH',
              });
            }
          }
        }
      } catch (err) {
        Logger.error('AppointmentReminderJob tick failed', err);
      }
    });

    Logger.info('AppointmentReminderJob started');
  },

  stop(): void {
    if (task) {
      task.stop();
      task = null;
      Logger.info('AppointmentReminderJob stopped');
    }
  },
};