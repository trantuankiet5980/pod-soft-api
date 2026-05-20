import { Injectable, Logger } from "@nestjs/common";

export interface RetryOptions {
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}

@Injectable()
export class ApiRetryService {
  private readonly logger = new Logger(ApiRetryService.name);

  async execute<T>(
    label: string,
    handler: () => Promise<T>,
    options: RetryOptions = {},
  ): Promise<T> {
    const attempts = options.attempts ?? 3;
    const baseDelayMs = options.baseDelayMs ?? 500;
    const maxDelayMs = options.maxDelayMs ?? 5000;
    let lastError: unknown;

    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      try {
        return await handler();
      } catch (error) {
        lastError = error;
        if (attempt === attempts) break;

        const delay = Math.min(baseDelayMs * 2 ** (attempt - 1), maxDelayMs);
        this.logger.warn(
          `${label} failed on attempt ${attempt}/${attempts}; retrying in ${delay}ms`,
        );
        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
