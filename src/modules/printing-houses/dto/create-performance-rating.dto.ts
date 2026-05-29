import { IsString, IsOptional, IsInt, Min, Max, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreatePerformanceRatingDto {
  @ApiPropertyOptional({ example: "JOB-999" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  jobReference?: string;

  @ApiProperty({ example: 5, description: "1-5 stars" })
  @IsInt()
  @Min(1)
  @Max(5)
  scoreQuality: number;

  @ApiProperty({ example: 4 })
  @IsInt()
  @Min(1)
  @Max(5)
  scoreDelivery: number;

  @ApiProperty({ example: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  scoreCommunication: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(1)
  @Max(5)
  scoreProblemHandling: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
