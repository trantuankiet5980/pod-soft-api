import { INestApplicationContext, Logger } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Server, ServerOptions } from 'socket.io';
import { RequestHandler } from 'express';

/**
 * Custom Socket.IO adapter that shares the express-session middleware
 * with the WebSocket handshake, allowing Socket.IO to authenticate
 * users via the same session cookie used by REST endpoints.
 */
export class SessionIoAdapter extends IoAdapter {
  private readonly logger = new Logger(SessionIoAdapter.name);

  constructor(
    app: INestApplicationContext,
    private readonly sessionMiddleware: RequestHandler,
    private readonly passportInit: RequestHandler,
    private readonly passportSession: RequestHandler,
  ) {
    super(app);
  }

  createIOServer(port: number, options?: Partial<ServerOptions>): Server {
    const server: Server = super.createIOServer(port, {
      ...options,
      cors: {
        origin: true, // Echoes the request origin back to allow cross-origin connections
        credentials: true,
      },
    });

    // Run session + passport middleware on the Socket.IO handshake
    server.engine.use(this.sessionMiddleware);
    server.engine.use(this.passportInit);
    server.engine.use(this.passportSession);

    this.logger.log('SessionIoAdapter: session middleware attached to Socket.IO');

    return server;
  }
}
