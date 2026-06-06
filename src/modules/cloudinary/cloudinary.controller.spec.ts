import { Test, TestingModule } from '@nestjs/testing';
import { CloudinaryController } from './cloudinary.controller';
import { CloudinaryService } from './cloudinary.service';
import { BadRequestException } from '@nestjs/common';
import { AuthenticatedGuard } from '../auth/guards/authenticated.guard';

describe('CloudinaryController', () => {
  let controller: CloudinaryController;

  const mockCloudinaryService = {
    uploadImage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CloudinaryController],
      providers: [
        {
          provide: CloudinaryService,
          useValue: mockCloudinaryService,
        },
      ],
    })
      .overrideGuard(AuthenticatedGuard)
      .useValue({ canActivate: jest.fn(() => true) })
      .compile();

    controller = module.get<CloudinaryController>(CloudinaryController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadImage', () => {
    it('should throw BadRequestException if no file is provided', async () => {
      await expect(
        controller.uploadImage(undefined as any, 'folder', 'name'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should upload image successfully', async () => {
      const mockFile = { buffer: Buffer.from('test') } as Express.Multer.File;
      mockCloudinaryService.uploadImage.mockResolvedValue({ url: 'http://example.com/image.png' });

      const result = await controller.uploadImage(mockFile, 'folder', 'name');
      expect(result).toEqual({ url: 'http://example.com/image.png' });
      expect(mockCloudinaryService.uploadImage).toHaveBeenCalledWith(mockFile, 'folder', 'name');
    });

    it('should use default folder if none provided', async () => {
      const mockFile = { buffer: Buffer.from('test') } as Express.Multer.File;
      mockCloudinaryService.uploadImage.mockResolvedValue({ url: 'http://example.com/image.png' });

      const result = await controller.uploadImage(mockFile, undefined as any, 'name');
      expect(result).toEqual({ url: 'http://example.com/image.png' });
      expect(mockCloudinaryService.uploadImage).toHaveBeenCalledWith(mockFile, 'Uncategorized', 'name');
    });

    it('should throw BadRequestException if upload fails', async () => {
      const mockFile = { buffer: Buffer.from('test') } as Express.Multer.File;
      mockCloudinaryService.uploadImage.mockRejectedValue(new Error('Upload failed'));

      await expect(
        controller.uploadImage(mockFile, 'folder', 'name'),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
