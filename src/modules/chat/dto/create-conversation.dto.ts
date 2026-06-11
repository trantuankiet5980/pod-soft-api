import { IsInt, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateConversationDto {
  @ApiProperty({ description: 'ID of the other user to start a conversation with' })
  @IsNotEmpty()
  @IsInt()
  userId: number;
}
