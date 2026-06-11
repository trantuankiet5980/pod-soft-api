import { IsString, IsNotEmpty } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateTaskCommentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  content: string;
}
