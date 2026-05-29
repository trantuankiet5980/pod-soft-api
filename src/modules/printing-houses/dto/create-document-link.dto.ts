import { IsString, IsOptional, MaxLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateDocumentLinkDto {
  @ApiProperty({ example: "Q4 Pricing Sheet" })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: "https://docs.google.com/..." })
  @IsString()
  url: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
