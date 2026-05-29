import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : "Internal server error";

    this.logger.error(
      `[${request.method} ${request.url}] HTTP Status: ${status} Error Message: ${JSON.stringify(message)}`,
      exception instanceof Error ? exception.stack : "",
    );

    let customMessage =
      typeof message === "string"
        ? message
        : (message as any).message || message;

    if (status === HttpStatus.FORBIDDEN && customMessage === "Forbidden resource") {
      customMessage = "You do not have permission to perform this action.";
    }

    response.status(status).json({
      statusCode: status,
      message: customMessage,
      error: typeof message === "string" ? undefined : (message as any).error,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}
