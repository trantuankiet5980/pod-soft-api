import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsArray, IsNumber, ArrayMinSize } from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: 'My Group Name', description: 'Name of the group' })
  @IsString()
  name: string;

  @ApiProperty({ type: [Number], example: [1, 2, 3], description: 'List of user IDs to add to the group' })
  @IsArray()
  @IsNumber({}, { each: true })
  @ArrayMinSize(1)
  participants: number[];
}
