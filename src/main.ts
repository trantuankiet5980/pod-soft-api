process.env.TZ = "UTC"; // MUST be at the very top to ensure pg driver reads timestamps as UTC

import {
  ClassSerializerInterceptor,
  Logger,
  ValidationPipe,
  VersioningType,
} from "@nestjs/common";
import { NestFactory, Reflector } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import session from "express-session";
import cookieParser from "cookie-parser";
import passport from "passport";
import pgSession from "connect-pg-simple";
import { Client } from "pg";
import { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";
import { SessionIoAdapter } from "./common/adapters/session-io.adapter";

/** Đảm bảo các cột mới tồn tại trong DB trước khi server nhận request */
async function ensureSchema(logger: Logger) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  try {
    await client.connect();
    await client.query(
      `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS email varchar(100)`
    );
    await client.query(
      `ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url text`
    );
    // Thêm UNIQUE constraint nếu chưa có
    await client.query(`
      DO $body$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'UQ_users_email'
        ) THEN
          ALTER TABLE public.users ADD CONSTRAINT "UQ_users_email" UNIQUE (email);
        END IF;
      END
      $body$;
    `);
    logger.log("[ensureSchema] Schema verified: email, avatar_url columns OK");
  } catch (err) {
    logger.error("[ensureSchema] Failed to ensure schema:", (err as Error).message);
  } finally {
    await client.end();
  }
}

async function bootstrap() {
  const logger = new Logger("Bootstrap");

  if (process.env.NODE_ENV !== "production") {
    logger.warn(
      "[Security] Server is NOT running in production mode (NODE_ENV !== 'production'). " +
      "Session cookies will not have the Secure flag. Do not use this in a public environment."
    );
  }

  // Đảm bảo schema DB luôn đúng trước khi nhận request
  await ensureSchema(logger);

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });
  const trustProxyHops = parseInt(process.env.TRUST_PROXY_HOPS || "1", 10);
  app.set("trust proxy", trustProxyHops);

  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (!allowedOrigins?.length) {
    logger.warn(
      "[Security] ALLOWED_ORIGINS is empty — CORS will reject all cross-origin requests. " +
      "Set ALLOWED_ORIGINS env variable for production.",
    );
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );

  app.use(cookieParser());

  app.enableCors({
    origin: allowedOrigins?.length ? allowedOrigins : false,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Shopify-Hmac-Sha256",
      "X-Shopify-Topic",
      "X-Shopify-Shop-Domain",
      "X-XSRF-TOKEN",
    ],
    exposedHeaders: ["Content-Disposition"],
  });

  const sessionSecret = process.env.JWT_SECRET;
  if (!sessionSecret) {
    throw new Error(
      "[Security] JWT_SECRET environment variable is required. " +
      "Generate one with: node -e \"console.log(require('crypto').randomBytes(64).toString('hex'))\"",
    );
  }

  const PgSessionStore = pgSession(session);
  const sessionMiddleware = session({
    store: new PgSessionStore({
      conString: process.env.DATABASE_URL,
      tableName: "session",
      createTableIfMissing: true,
    }),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true, // Tự động gia hạn thời gian sống của cookie thêm 7 ngày sau mỗi request
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  });

  app.use(sessionMiddleware);

  const passportInit = passport.initialize();
  const passportSession = passport.session();
  app.use(passportInit);
  app.use(passportSession);

  // Share session with Socket.IO for WebSocket authentication
  app.useWebSocketAdapter(
    new SessionIoAdapter(app, sessionMiddleware, passportInit, passportSession),
  );

  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  const config = new DocumentBuilder()
    .setTitle("OPS Manager API")
    .setDescription("The API documentation for OPS Manager System")
    .setVersion("1.0")
    .addCookieAuth("connect.sid")
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("v1/docs", app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT || 3000;
  const host = process.env.HOST || "0.0.0.0";
  await app.listen(port, host);
  logger.log(`Application is running on: ${await app.getUrl()}`);
}
bootstrap();
