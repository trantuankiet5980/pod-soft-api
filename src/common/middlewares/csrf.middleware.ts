import { Injectable, NestMiddleware, ForbiddenException } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";
import { randomBytes } from "crypto";

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // 1. Generate CSRF token if it doesn't exist
    let csrfToken = req.cookies?.["XSRF-TOKEN"];
    if (!csrfToken) {
      csrfToken = randomBytes(32).toString("hex");
      res.cookie("XSRF-TOKEN", csrfToken, {
        httpOnly: false, // Must be accessible to frontend JS
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }

    // 2. Validate token on state-modifying requests
    const safeMethods = ["GET", "HEAD", "OPTIONS"];
    if (!safeMethods.includes(req.method)) {
      const headerToken = req.headers["x-xsrf-token"];
      
      // Allow bypass for Shopify Webhooks which use HMAC
      if (req.originalUrl.startsWith("/v1/webhooks/shopify")) {
        return next();
      }

      if (!headerToken || headerToken !== csrfToken) {
        throw new ForbiddenException("Invalid or missing CSRF token");
      }
    }

    next();
  }
}
