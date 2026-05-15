import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty, MaxLength } from "class-validator";

export class CreatePlatformDto {
  @ApiProperty({ example: "Shopify" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  platformName: string;
}
