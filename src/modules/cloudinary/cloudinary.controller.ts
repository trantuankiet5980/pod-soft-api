import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  Body,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from './cloudinary.service';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { AuthenticatedGuard } from '../auth/guards/authenticated.guard';
import { AuthenticatedOnly } from '../../common/decorators/authenticated-only.decorator';

@ApiTags('Cloudinary')
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Controller('cloudinary')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('upload')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Upload a media file to Cloudinary' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  async uploadMedia(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder: string,
    @Body('fileName') fileName: string,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    const isImage = file.mimetype.startsWith('image/');
    const isVideo = file.mimetype.startsWith('video/');

    // Size limits based on file type
    let maxSize = 25 * 1024 * 1024; // Default: 25MB for docs
    if (isImage) maxSize = 10 * 1024 * 1024; // 10MB for images
    if (isVideo) maxSize = 50 * 1024 * 1024; // 50MB for videos

    if (file.size > maxSize) {
      throw new BadRequestException(`File size exceeds the limit (${maxSize / 1024 / 1024}MB)`);
    }

    try {
      const result = await this.cloudinaryService.uploadImage(
        file,
        folder || 'Uncategorized',
        fileName,
      );
      return { url: result.url, type: file.mimetype };
    } catch {
      throw new BadRequestException('Media upload failed');
    }
  }
}
