import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsOptional, IsEnum } from "class-validator";

export class CreateSubcategoryDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ enum: ["HARDWARE", "SOFTWARE"] })
  @IsEnum(["HARDWARE", "SOFTWARE"])
  @IsNotEmpty()
  type: string;

  @ApiPropertyOptional({ description: 'Icon name from lucide-react', example: 'monitor' })
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;
}
