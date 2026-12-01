import prisma from '../prisma';
import { NotificationType, NotificationPriority } from '@prisma/client';
import Logger from '../config/logger';
import { SocketService } from '../services/socket.service';

interface NotifyPayload {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, any>;
  priority?: NotificationPriority;
}

export const notify = async (p: NotifyPayload) => {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: p.userId,
        type: p.type,
        title: p.title,
        message: p.message,
        data: p.data ?? {},
        priority: p.priority ?? NotificationPriority.NORMAL,
      },
    });

    // Push real-time if socket is up
    try {
      SocketService.getIO()
        .to(`user:${p.userId}`)
        .emit('notification:new', notification);
    } catch {
    }

    return notification;
  } catch (err) {
    Logger.error('notify failed', err);
  }
};