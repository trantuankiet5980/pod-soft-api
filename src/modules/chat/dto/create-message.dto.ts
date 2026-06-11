import { IsNotEmpty, IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateMessageDto {
  @ApiProperty({ description: 'Message content' })
  @IsNotEmpty()
  @IsString()
  content: string;

  @ApiPropertyOptional({ description: 'Message type', enum: ['text', 'image', 'file'], default: 'text' })
  @IsOptional()
  @IsEnum(['text', 'image', 'file'])
  type?: 'text' | 'image' | 'file';
}
