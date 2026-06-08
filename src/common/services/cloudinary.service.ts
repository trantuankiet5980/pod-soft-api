import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
}

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);
  private configured = false;

  constructor(private readonly configService: ConfigService) {
    const cloudName = this.configService.get<string>("cloudinary.cloudName");
    const apiKey = this.configService.get<string>("cloudinary.apiKey");
    const apiSecret = this.configService.get<string>("cloudinary.apiSecret");

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
      this.configured = true;
    } else {
      this.logger.warn("Cloudinary credentials not configured; image uploads will be skipped");
    }
  }

  async uploadBuffer(
    buffer: Buffer,
    options: { folder?: string; publicId?: string; format?: string } = {},
  ): Promise<CloudinaryUploadResult | null> {
    if (!this.configured) return null;

    const folder = options.folder ?? "CostCenter";
    const uploadOptions: Record<string, unknown> = {
      folder,
      resource_type: "image",
      overwrite: true,
      ...(options.publicId ? { public_id: options.publicId } : {}),
      ...(options.format ? { format: options.format } : {}),
    };

    return new Promise((resolve) => {
      const stream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error: Error | undefined, result: UploadApiResponse | undefined) => {
          if (error) {
            this.logger.warn(`Cloudinary upload failed: ${error.message}`);
            resolve(null);
          } else {
            resolve({
              url: result!.secure_url,
              publicId: result!.public_id,
            });
          }
        },
      );
      stream.end(buffer);
    });
  }

  async uploadMany(
    items: { buffer: Buffer; publicId?: string }[],
    options: { folder?: string; concurrency?: number } = {},
  ): Promise<(string | null)[]> {
    const concurrency = options.concurrency ?? 5;
    const results: (string | null)[] = new Array(items.length).fill(null);

    for (let i = 0; i < items.length; i += concurrency) {
      const batch = items.slice(i, i + concurrency);
      const batchResults = await Promise.all(
        batch.map((item) =>
          this.uploadBuffer(item.buffer, {
            folder: options.folder ?? "CostCenter",
            publicId: item.publicId,
          }),
        ),
      );
      for (let j = 0; j < batchResults.length; j++) {
        results[i + j] = batchResults[j]?.url ?? null;
      }
    }

    return results;
  }
}
