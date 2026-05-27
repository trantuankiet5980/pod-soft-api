import { IsArray, IsInt, ArrayNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignUsersDto {
  @ApiProperty({ type: [Number], description: 'List of User IDs to be assigned/removed/updated' })
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  userIds: number[];
}

export class AssignGroupsDto {
  @ApiProperty({ type: [Number], description: 'List of Group IDs to be assigned/removed/updated' })
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  groupIds: number[];
}
