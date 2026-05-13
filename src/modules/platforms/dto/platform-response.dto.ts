import { ApiProperty } from '@nestjs/swagger';

export class PlatformResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  platformName: string;

  @ApiProperty()
  isDeleted: boolean;
}
