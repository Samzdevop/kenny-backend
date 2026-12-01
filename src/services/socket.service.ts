import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from '../prisma';
import Logger from '../config/logger';

interface JwtPayload {
  id: string;
  email?: string;
  phone?: string;
}

interface AuthedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

export class SocketService {
  private static io: Server | null = null;
  private static userSockets: Map<string, Set<string>> = new Map();

  /**
   * Called once from server.ts: SocketService.initialize(httpServer)
   */
  static initialize(server: HttpServer): Server {
    if (this.io) return this.io;

    this.io = new Server(server, {
      cors: {
        origin: [
          'http://localhost:3000',
          'http://localhost:5173',
          'https://unihealthapp.vercel.app',
        ],
        credentials: true,
      },
      path: '/socket.io',
      pingTimeout: 60_000,
      pingInterval: 25_000,
    });

    /* ---------------- AUTH MIDDLEWARE ---------------- */
    this.io.use(async (socket: AuthedSocket, next) => {
      try {
        const rawToken =
          socket.handshake.auth?.token ||
          socket.handshake.headers?.authorization?.replace('Bearer ', '') ||
          (socket.handshake.query?.token as string);

        if (!rawToken) return next(new Error('Authentication required'));

        const payload = jwt.verify(rawToken, process.env.JWT_SECRET!) as JwtPayload;

        const user = await prisma.user.findUnique({
          where: { id: payload.id },
          select: { id: true, role: true, isSuspended: true, isDeleted: true },
        });

        if (!user) return next(new Error('User not found'));
        if (user.isSuspended || user.isDeleted) {
          return next(new Error('Account inactive'));
        }

        socket.userId = user.id;
        socket.userRole = user.role;
        next();
      } catch (err: any) {
        Logger.warn(`Socket auth failed: ${err?.message}`);
        next(new Error('Invalid or expired token'));
      }
    });

    /* ---------------- CONNECTION ---------------- */
    this.io.on('connection', (socket: AuthedSocket) => {
      const userId = socket.userId!;
      const role = socket.userRole;

      Logger.info(`Socket connected: user=${userId} role=${role} socket=${socket.id}`);

      // personal room — every notification for this user goes here
      socket.join(`user:${userId}`);
      // role-based room (broadcast to all doctors, etc.)
      socket.join(`role:${role}`);

      // track open sockets per user
      if (!this.userSockets.has(userId)) this.userSockets.set(userId, new Set());
      this.userSockets.get(userId)!.add(socket.id);

      // broadcast presence
      this.io!.emit('user:online', { userId, role });

      /* ---- APPOINTMENT (video room) ---- */
      socket.on('appointment:join', (appointmentId: string) => {
        if (!appointmentId) return;
        socket.join(`appointment:${appointmentId}`);
        socket
          .to(`appointment:${appointmentId}`)
          .emit('appointment:peer_joined', { userId, socketId: socket.id });
        Logger.info(`user=${userId} joined appointment:${appointmentId}`);
      });

      socket.on('appointment:leave', (appointmentId: string) => {
        if (!appointmentId) return;
        socket.leave(`appointment:${appointmentId}`);
        socket
          .to(`appointment:${appointmentId}`)
          .emit('appointment:peer_left', { userId, socketId: socket.id });
      });

      /* ---- IN-CALL SIGNALLING (optional, for chat/screen-share) ---- */
      socket.on(
        'appointment:signal',
        (payload: { appointmentId: string; event: string; data: any }) => {
          if (!payload?.appointmentId) return;
          socket
            .to(`appointment:${payload.appointmentId}`)
            .emit('appointment:signal', { from: userId, ...payload });
        },
      );

      /* ---- DISCONNECT ---- */
      socket.on('disconnect', (reason) => {
        Logger.info(`Socket disconnected: user=${userId} socket=${socket.id} reason=${reason}`);
        const set = this.userSockets.get(userId);
        if (set) {
          set.delete(socket.id);
          if (set.size === 0) {
            this.userSockets.delete(userId);
            this.io!.emit('user:offline', { userId });
          }
        }
      });
    });

    Logger.info('Socket.IO initialized');
    return this.io;
  }

  /* ---------------- ACCESSORS ---------------- */

  static getIO(): Server {
    if (!this.io) {
      throw new Error('Socket.IO not initialized. Call SocketService.initialize(server) first.');
    }
    return this.io;
  }

  static isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId);
  }

  static getOnlineUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }

  /* ---------------- EMITTERS ---------------- */

  /** Send an event to one user's personal room (all their open tabs/devices). */
  static emitToUser(userId: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(event, data);
  }

  /** Send an event to every user with a given role. */
  static emitToRole(role: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`role:${role}`).emit(event, data);
  }

  /** Send an event to a specific appointment's video room. */
  static emitToAppointment(appointmentId: string, event: string, data: any): void {
    if (!this.io) return;
    this.io.to(`appointment:${appointmentId}`).emit(event, data);
  }

  /** Broadcast to all connected clients. */
  static broadcast(event: string, data: any): void {
    if (!this.io) return;
    this.io.emit(event, data);
  }

  /* ---------------- SHUTDOWN ---------------- */

  /** Graceful close — call from gracefulShutdown(). */
  static close(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.io) return resolve();
      this.io.close(() => {
        this.io = null;
        this.userSockets.clear();
        Logger.info('Socket.IO closed');
        resolve();
      });
    });
  }
}