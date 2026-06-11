import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsNumber } from 'class-validator';

export class UpdateGroupMembersDto {
  @ApiProperty({ type: [Number], example: [1, 2, 3], description: 'Updated list of user IDs' })
  @IsArray()
  @IsNumber({}, { each: true })
  participants: number[];
}
