import { IsArray, IsInt } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class TaskWorkspaceMemberDto {
  @ApiProperty({ type: [Number] })
  @IsArray()
  @IsInt({ each: true })
  userIds: number[];
}
