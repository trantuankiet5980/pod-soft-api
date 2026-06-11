import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiCookieAuth, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ChatService } from './chat.service';
import { ChatTicket, ChatTicketDocument } from './schemas/chat-ticket.schema';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupMembersDto } from './dto/update-group-members.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequestUser } from '../../common/types/request-user.interface';
import { AuthenticatedOnly } from '../../common/decorators/authenticated-only.decorator';

@Controller('chat')
@ApiTags('Chat')
@ApiCookieAuth()
@ApiBearerAuth()
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    @InjectModel(ChatTicket.name)
    private readonly chatTicketModel: Model<ChatTicketDocument>,
  ) {}

  @Get('ticket')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get a temporary ticket for WebSocket authentication' })
  async getSocketTicket(@Req() req: any) {
    // Generate a simple random ticket
    const ticket = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    await this.chatTicketModel.create({
      ticket,
      user: {
        id: req.user.id,
        username: req.user.username,
        fullName: req.user.fullName,
      },
    });
    return { ticket };
  }

  @Get('conversations')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'List all conversations for the current user' })
  @ApiResponse({ status: 200, description: 'List of conversations with other user info' })
  async getConversations(@CurrentUser() user: RequestUser) {
    return this.chatService.getConversations(user.id);
  }

  @Post('conversations')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Create or get a conversation with another user' })
  @ApiResponse({ status: 201, description: 'Conversation created or retrieved' })
  async createConversation(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateConversationDto,
  ) {
    return this.chatService.getOrCreateConversation(user.id, dto.userId);
  }

  @Post('conversations/group')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Create a new group conversation' })
  @ApiResponse({ status: 201, description: 'Group created' })
  async createGroup(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateGroupDto,
  ) {
    return this.chatService.createGroup(user.id, dto.name, dto.participants);
  }

  @Put('conversations/group/:id/members')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Update group members (owner only)' })
  @ApiResponse({ status: 200, description: 'Group members updated' })
  async updateGroupMembers(
    @CurrentUser() user: RequestUser,
    @Param('id') conversationId: string,
    @Body() dto: UpdateGroupMembersDto,
  ) {
    return this.chatService.updateGroupMembers(user.id, conversationId, dto.participants);
  }

  @Get('conversations/:id/messages')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get paginated messages for a conversation' })
  @ApiQuery({ name: 'cursor', required: false, description: 'Message ID cursor for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of messages to load (default 50)' })
  @ApiResponse({ status: 200, description: 'Paginated messages' })
  async getMessages(
    @CurrentUser() user: RequestUser,
    @Param('id') conversationId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
  ) {
    return this.chatService.getMessages(
      conversationId,
      user.id,
      cursor,
      limit ? Math.min(limit, 100) : 20,
    );
  }

  @Get('conversations/:id/media')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get paginated media (images/files) for a conversation' })
  @ApiQuery({ name: 'cursor', required: false, description: 'Message ID cursor for pagination' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of media items to load (default 20)' })
  @ApiResponse({ status: 200, description: 'Paginated media items' })
  async getConversationMedia(
    @CurrentUser() user: RequestUser,
    @Param('id') conversationId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
  ) {
    return this.chatService.getConversationMedia(
      conversationId,
      user.id,
      cursor,
      limit ? Math.min(limit, 50) : 20,
    );
  }

  @Get('conversations/:id/members')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get members of a conversation' })
  @ApiResponse({ status: 200, description: 'List of members' })
  async getConversationMembers(
    @CurrentUser() user: RequestUser,
    @Param('id') conversationId: string,
  ) {
    return this.chatService.getConversationMembers(conversationId, user.id);
  }

  @Get('conversations/:id/search')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Search messages in a conversation' })
  @ApiQuery({ name: 'q', required: true, description: 'Search keyword' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of results to return' })
  @ApiResponse({ status: 200, description: 'List of matched messages' })
  async searchMessages(
    @CurrentUser() user: RequestUser,
    @Param('id') conversationId: string,
    @Query('q') query: string,
    @Query('limit') limit?: number,
  ) {
    if (!query || query.trim().length === 0) {
      return [];
    }
    return this.chatService.searchMessages(
      conversationId,
      user.id,
      query.trim(),
      limit ? Math.min(limit, 50) : 20,
    );
  }

  @Get('users')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Search users for starting a conversation' })
  @ApiQuery({ name: 'q', required: true, description: 'Search query (name or username)' })
  @ApiResponse({ status: 200, description: 'List of matching users' })
  async searchUsers(
    @CurrentUser() user: RequestUser,
    @Query('q') query: string,
  ) {
    if (!query || query.trim().length === 0) {
      return [];
    }
    return this.chatService.searchUsers(query.trim(), user.id);
  }

  @Delete('messages/:id')
  @AuthenticatedOnly()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a message (only sender can delete)' })
  @ApiResponse({ status: 204, description: 'Message deleted' })
  async deleteMessage(
    @CurrentUser() user: RequestUser,
    @Param('id') messageId: string,
  ) {
    await this.chatService.deleteMessage(messageId, user.id);
  }
}
