import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation, ConversationDocument } from './schemas/conversation.schema';
import { Message, MessageDocument } from './schemas/message.schema';
import { User } from '../users/entities/user.entity';

export interface ChatUserInfo {
  id: number;
  username: string;
  fullName: string;
  avatarUrl: string | null;
  position: string;
  department: string | null;
}

export interface ConversationWithUser {
  _id: string;
  participants: number[];
  type: 'direct' | 'group' | 'department' | 'allCompany';
  name?: string;
  avatarUrl?: string;
  departmentId?: number;
  ownerId?: number;
  memberCount?: number;
  lastMessage: { content: string; senderId: number; createdAt: Date } | null;
  unreadCount?: number;
  mutedBy?: number[];
  lastMessageAt: Date;
  otherUser: ChatUserInfo;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectModel(Conversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(Message.name)
    private readonly messageModel: Model<MessageDocument>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Get or create a 1v1 conversation between two users.
   * Participants are always stored sorted ascending to guarantee uniqueness.
   */
  async getOrCreateConversation(
    currentUserId: number,
    otherUserId: number,
  ): Promise<ConversationWithUser> {
    if (currentUserId === otherUserId) {
      throw new BadRequestException('Cannot create a conversation with yourself');
    }

    // Verify the other user exists
    const otherUser = await this.userRepository.findOne({
      where: { id: otherUserId, isDeleted: false },
    });
    if (!otherUser) {
      throw new NotFoundException(`User #${otherUserId} not found`);
    }

    const participants = [currentUserId, otherUserId].sort((a, b) => a - b);

    let conversation = await this.conversationModel.findOne({ participants }).lean().exec();

    if (!conversation) {
      const doc = await this.conversationModel.create({
        participants,
        lastMessage: null,
        lastMessageAt: new Date(),
      });
      conversation = doc.toObject();
      this.logger.log(
        `Created conversation ${conversation._id} between users ${participants.join(', ')}`,
      );
    }

    return this.enrichConversation(conversation, currentUserId);
  }

  /**
   * List all conversations for a user, sorted by lastMessageAt desc.
   * Each conversation is enriched with the other user's info from PostgreSQL.
   */
  async getConversations(userId: number): Promise<ConversationWithUser[]> {
    const currentUser = await this.userRepository.findOne({ 
      where: { id: userId, isDeleted: false },
      relations: ['departmentObj']
    });
    if (!currentUser) throw new NotFoundException('User not found');

    // Ensure All Company
    let allCompanyChat = await this.conversationModel.findOne({ type: 'allCompany' });
    if (!allCompanyChat) {
      allCompanyChat = await this.conversationModel.create({ type: 'allCompany', name: 'All Company', participants: [], lastMessageAt: new Date() });
    }

    // Ensure Department
    if (currentUser.departmentId) {
      const deptChat = await this.conversationModel.findOne({ type: 'department', departmentId: currentUser.departmentId });
      const deptName = currentUser.departmentObj?.name || currentUser.department || 'Department';
      if (!deptChat) {
        await this.conversationModel.create({ type: 'department', departmentId: currentUser.departmentId, name: deptName, participants: [], lastMessageAt: new Date() });
      } else if (deptChat.name !== deptName && deptName !== 'Department') {
        await this.conversationModel.updateOne({ _id: deptChat._id }, { $set: { name: deptName } });
        deptChat.name = deptName;
      }
    }

    const query: any = {
      $or: [
        { participants: userId, deletedBy: { $ne: userId } },
        { type: 'allCompany', deletedBy: { $ne: userId } },
      ]
    };
    if (currentUser.departmentId) {
      query.$or.push({ type: 'department', departmentId: currentUser.departmentId, deletedBy: { $ne: userId } });
    }

    const conversations = await this.conversationModel
      .find(query)
      .sort({ lastMessageAt: -1 })
      .lean()
      .exec();

    if (conversations.length === 0) return [];

    // Normalize legacy conversations missing a type
    conversations.forEach(c => {
      if (!c.type) c.type = 'direct';
    });

    // Collect all other user IDs for 1v1 chats
    const otherUserIds = conversations.filter(c => c.type === 'direct').map((c) => {
      const other = c.participants.find((p) => p !== userId);
      return other ?? c.participants[0];
    });

    // Batch fetch user info from PostgreSQL
    let users: User[] = [];
    if (otherUserIds.length > 0) {
      users = await this.userRepository
        .createQueryBuilder('user')
        .where('user.id IN (:...ids)', { ids: [...new Set(otherUserIds)] })
        .andWhere('user.isDeleted = false')
        .getMany();
    }

    const userMap = new Map(users.map((u) => [u.id, u]));

    const conversationIds = conversations.map(c => c._id);

    // Get unread counts
    const unreadCounts = await this.messageModel.aggregate([
      { $match: { conversationId: { $in: conversationIds }, senderId: { $ne: userId }, readBy: { $ne: userId }, isDeleted: false, deletedBy: { $ne: userId } } },
      { $group: { _id: '$conversationId', count: { $sum: 1 } } }
    ]);
    const unreadMap = new Map(unreadCounts.map(u => [u._id.toString(), u.count]));

    // Get full last message
    const lastMessages = await this.messageModel.aggregate([
      { $match: { conversationId: { $in: conversationIds }, isDeleted: false, deletedBy: { $ne: userId } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$conversationId', lastMessage: { $first: '$$ROOT' } } }
    ]);
    const lastMessageMap = new Map(lastMessages.map(m => [m._id.toString(), m.lastMessage]));

    const hasAllCompany = conversations.some(c => c.type === 'allCompany');
    const deptIds = conversations.filter(c => c.type === 'department').map(c => c.departmentId);

    let allCompanyCount = 0;
    if (hasAllCompany) {
      allCompanyCount = await this.userRepository.count({ where: { isDeleted: false } });
    }

    const deptCountMap = new Map<number, number>();
    if (deptIds.length > 0) {
      const deptCounts = await this.userRepository
        .createQueryBuilder('user')
        .select('user.departmentId', 'departmentId')
        .addSelect('COUNT(user.id)', 'count')
        .where('user.departmentId IN (:...deptIds)', { deptIds: [...new Set(deptIds)] })
        .andWhere('user.isDeleted = false')
        .groupBy('user.departmentId')
        .getRawMany();
      deptCounts.forEach(r => deptCountMap.set(r.departmentId, parseInt(r.count, 10)));
    }

    return conversations.map((conversation) => {
      let otherUserInfo: ChatUserInfo = {
        id: 0,
        username: 'Unknown',
        fullName: 'Unknown',
        avatarUrl: null,
        position: '',
        department: null,
      };

      if (conversation.type === 'direct') {
        const otherUserId = conversation.participants.find((p) => p !== userId) ?? conversation.participants[0];
        const user = userMap.get(otherUserId);
        otherUserInfo = {
          id: otherUserId,
          username: user?.username ?? 'Unknown',
          fullName: user?.fullName ?? 'Unknown User',
          avatarUrl: user?.avatarUrl ?? null,
          position: user?.position ?? '',
          department: user?.department ?? null,
        };
      } else {
        otherUserInfo = {
          id: parseInt(conversation._id.toString().substring(0, 8), 16), // Mock ID for groups
          username: conversation.name || 'Group',
          fullName: conversation.name || 'Group',
          avatarUrl: conversation.avatarUrl || null,
          position: '',
          department: null,
        };
      }

      const lastMsg = lastMessageMap.get(conversation._id.toString());

      let memberCount = 0;
      if (conversation.type === 'allCompany') memberCount = allCompanyCount;
      else if (conversation.type === 'department' && conversation.departmentId) memberCount = deptCountMap.get(conversation.departmentId) || 0;
      else memberCount = conversation.participants.length;

      return {
        _id: conversation._id.toString(),
        participants: conversation.participants,
        type: conversation.type,
        name: conversation.name,
        avatarUrl: conversation.avatarUrl,
        departmentId: conversation.departmentId,
        ownerId: conversation.ownerId,
        memberCount,
        lastMessage: lastMsg ? { ...lastMsg, _id: lastMsg._id.toString() } : null,
        unreadCount: unreadMap.get(conversation._id.toString()) || 0,
        mutedBy: conversation.mutedBy || [],
        lastMessageAt: conversation.lastMessageAt,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        otherUser: otherUserInfo,
      } as any;
    }).filter(c => c.lastMessage !== null || c.type !== 'direct');
  }

  /**
   * Helper to verify if user is authorized to view a conversation
   */
  private async isParticipantOrAuthorized(conversation: Conversation, userId: number): Promise<boolean> {
    if (conversation.type === 'allCompany') return true;
    if (conversation.type === 'department') {
      const user = await this.userRepository.findOne({ where: { id: userId }, select: ['departmentId'] });
      return user?.departmentId === conversation.departmentId;
    }
    return conversation.participants.includes(userId);
  }

  async createGroup(userId: number, name: string, participants: number[]): Promise<any> {
    const allParticipants = [...new Set([...participants, userId])];
    
    // Verify users exist
    const users = await this.userRepository.findByIds(allParticipants);
    if (users.length !== allParticipants.length) {
      throw new BadRequestException('One or more users not found');
    }

    const doc = await this.conversationModel.create({
      type: 'group',
      name,
      participants: allParticipants,
      ownerId: userId,
      lastMessage: null,
      lastMessageAt: new Date(),
    });

    return doc.toObject();
  }

  async updateGroupMembers(userId: number, conversationId: string, participants: number[]): Promise<any> {
    const conversation = await this.conversationModel.findById(conversationId);
    if (!conversation || conversation.type !== 'group') throw new NotFoundException('Group not found');
    if (conversation.ownerId !== userId) throw new ForbiddenException('Only owner can modify members');

    const allParticipants = [...new Set([...participants, userId])];
    conversation.participants = allParticipants;
    await conversation.save();
    return conversation.toObject();
  }

  /**
   * Get paginated messages for a conversation (cursor-based).
   * Validates that the requesting user is a participant.
   */
  async getMessages(
    conversationId: string,
    userId: number,
    cursor?: string,
    limit: number = 50,
  ): Promise<{ messages: any[]; nextCursor: string | null }> {
    if (!Types.ObjectId.isValid(conversationId)) {
      throw new BadRequestException('Invalid conversation ID');
    }

    const conversation = await this.conversationModel.findById(conversationId).exec();
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    const isAuthorized = await this.isParticipantOrAuthorized(conversation, userId);
    if (!isAuthorized) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const query: Record<string, unknown> = {
      conversationId: new Types.ObjectId(conversationId),
      deletedBy: { $ne: userId },
    };

    // Cursor-based pagination: load messages older than cursor
    if (cursor && Types.ObjectId.isValid(cursor)) {
      query._id = { $lt: new Types.ObjectId(cursor) };
    }

    const messages = await this.messageModel
      .find(query)
      .sort({ _id: -1 })
      .limit(limit + 1) // fetch one extra to check if there are more
      .lean()
      .exec();

    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop(); // remove the extra
    }

    const formattedMessages = messages.reverse().map((msg: any) => {
      const formatted = { ...msg };
      if (msg._id) formatted._id = msg._id.toString();
      if (msg.conversationId) formatted.conversationId = msg.conversationId.toString();
      if (msg.replyTo) formatted.replyTo = msg.replyTo.toString();
      return formatted;
    });

    return {
      messages: formattedMessages, // chronological order
      nextCursor: hasMore ? messages[0]._id.toString() : null,
    };
  }

  /**
   * Get media (images/files) for a conversation.
   * Validates that the requesting user is a participant.
   */
  async getConversationMedia(
    conversationId: string,
    userId: number,
    cursor?: string,
    limit: number = 20,
  ): Promise<{ media: any[]; nextCursor: string | null }> {
    if (!Types.ObjectId.isValid(conversationId)) {
      throw new BadRequestException('Invalid conversation ID');
    }

    const conversation = await this.conversationModel.findById(conversationId).exec();
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    const isAuthorized = await this.isParticipantOrAuthorized(conversation, userId);
    if (!isAuthorized) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const query: Record<string, unknown> = {
      conversationId: new Types.ObjectId(conversationId),
      deletedBy: { $ne: userId },
      isDeleted: false,
      attachments: { $exists: true, $ne: [] },
    };

    if (cursor && Types.ObjectId.isValid(cursor)) {
      query._id = { $lt: new Types.ObjectId(cursor) };
    }

    const messages = await this.messageModel
      .find(query)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean()
      .exec();

    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop();
    }

    const mediaList = messages.map((msg: any) => {
      return {
        _id: msg._id.toString(),
        createdAt: msg.createdAt,
        senderId: msg.senderId,
        attachments: msg.attachments,
      };
    });

    return {
      media: mediaList,
      nextCursor: hasMore ? messages[messages.length - 1]._id.toString() : null,
    };
  }

  /**
   * Search messages in a conversation.
   * Validates that the requesting user is a participant.
   */
  async searchMessages(
    conversationId: string,
    userId: number,
    keyword: string,
    limit: number = 20,
  ): Promise<any[]> {
    if (!Types.ObjectId.isValid(conversationId)) {
      throw new BadRequestException('Invalid conversation ID');
    }

    const conversation = await this.conversationModel.findById(conversationId).exec();
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    const isAuthorized = await this.isParticipantOrAuthorized(conversation, userId);
    if (!isAuthorized) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const messages = await this.messageModel
      .find({
        conversationId: new Types.ObjectId(conversationId),
        deletedBy: { $ne: userId },
        isDeleted: false,
        content: { $regex: keyword, $options: 'i' },
      })
      .sort({ _id: -1 })
      .limit(limit)
      .lean()
      .exec();

    return messages.map((msg: any) => {
      const formatted = { ...msg };
      if (msg._id) formatted._id = msg._id.toString();
      if (msg.conversationId) formatted.conversationId = msg.conversationId.toString();
      if (msg.replyTo) formatted.replyTo = msg.replyTo.toString();
      return formatted;
    });
  }

  /**
   * Create a message in a conversation.
   * Updates the conversation's lastMessage and lastMessageAt.
   */
  async sendMessage(
    conversationId: string,
    senderId: number,
    content: string,
    type: 'text' | 'image' | 'file' = 'text',
  ): Promise<MessageDocument> {
    if (!Types.ObjectId.isValid(conversationId)) {
      throw new BadRequestException('Invalid conversation ID');
    }

    const conversation = await this.conversationModel.findById(conversationId).exec();
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    if (!conversation.participants.includes(senderId)) {
      throw new ForbiddenException('You are not a participant of this conversation');
    }

    const message = await this.messageModel.create({
      conversationId: new Types.ObjectId(conversationId),
      senderId,
      content,
      type,
    });

    // Update conversation with last message info
    await this.conversationModel.findByIdAndUpdate(conversationId, {
      lastMessage: {
        content: content.length > 100 ? content.substring(0, 100) + '...' : content,
        senderId,
        createdAt: message.createdAt,
      },
      lastMessageAt: message.createdAt,
      deletedBy: [], // Clear deletedBy so the conversation reappears
    });

    this.logger.debug(
      `Message ${message._id} sent by user ${senderId} in conversation ${conversationId}`,
    );

    return message;
  }

  /**
   * Soft delete a message. Only the sender can delete their own messages.
   */
  async deleteMessage(messageId: string, userId: number): Promise<void> {
    if (!Types.ObjectId.isValid(messageId)) {
      throw new BadRequestException('Invalid message ID');
    }

    const message = await this.messageModel.findById(messageId).exec();
    if (!message) {
      throw new NotFoundException('Message not found');
    }
    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    message.isDeleted = true;
    message.content = ''; // Clear content on delete
    await message.save();
  }

  /**
   * Search users by name for the contact list.
   * Excludes the current user and deleted users.
   */
  async searchUsers(query: string, currentUserId: number): Promise<ChatUserInfo[]> {
    const users = await this.userRepository
      .createQueryBuilder('user')
      .where('user.isDeleted = false')
      .andWhere('user.id != :currentUserId', { currentUserId })
      .andWhere(
        '(user.username ILIKE :q OR user.fullName ILIKE :q)',
        { q: `%${query}%` },
      )
      .orderBy('user.fullName', 'ASC')
      .limit(20)
      .getMany();

    return users.map((u) => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName ?? u.username,
      avatarUrl: u.avatarUrl ?? null,
      position: u.position ?? '',
      department: u.department ?? null,
    }));
  }

  /**
   * Get the other user's ID from a conversation.
   */
  getOtherUserId(conversation: { participants: number[] }, currentUserId: number): number {
    return conversation.participants.find((p: number) => p !== currentUserId) ?? conversation.participants[0];
  }

  async getConversationMembers(conversationId: string, currentUserId: number) {
    const conversation = await this.conversationModel.findById(conversationId);
    if (!conversation) throw new NotFoundException('Conversation not found');

    const hasAccess = await this.isParticipantOrAuthorized(conversation, currentUserId);
    if (!hasAccess) throw new ForbiddenException('Not a participant');

    let query = this.userRepository.createQueryBuilder('user')
      .select([
        'user.id',
        'user.username',
        'user.fullName',
        'user.avatarUrl',
        'user.position',
        'user.department',
      ])
      .where('user.isDeleted = false');

    if (conversation.type === 'allCompany') {
      // Fetch all active users
    } else if (conversation.type === 'department' && conversation.departmentId) {
      query = query.andWhere('user.departmentId = :deptId', { deptId: conversation.departmentId });
    } else {
      if (!conversation.participants || conversation.participants.length === 0) return [];
      query = query.andWhere('user.id IN (:...ids)', { ids: conversation.participants });
    }

    const users = await query.getMany();

    // Map to ChatUserInfo and identify the owner
    const members = users.map(u => ({
      id: u.id,
      username: u.username,
      fullName: u.fullName || u.username,
      avatarUrl: u.avatarUrl,
      position: u.position,
      department: u.department,
      isOwner: conversation.ownerId === u.id,
      isCurrentUser: u.id === currentUserId,
    }));

    // Sort: current user first, then owner, then others
    members.sort((a, b) => {
      if (a.isCurrentUser) return -1;
      if (b.isCurrentUser) return 1;
      if (a.isOwner) return -1;
      if (b.isOwner) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

    return members;
  }

  private async enrichConversation(
    conversation: any,
    currentUserId: number,
  ): Promise<ConversationWithUser> {
    const otherUserId = this.getOtherUserId(conversation, currentUserId);
    const user = await this.userRepository.findOne({
      where: { id: otherUserId, isDeleted: false },
    });

    let memberCount = 0;
    if (conversation.type === 'allCompany') memberCount = await this.userRepository.count({ where: { isDeleted: false } });
    else if (conversation.type === 'department' && conversation.departmentId) memberCount = await this.userRepository.count({ where: { departmentId: conversation.departmentId, isDeleted: false } });
    else memberCount = conversation.participants.length;

    return {
      _id: conversation._id.toString(),
      participants: conversation.participants,
      type: conversation.type || 'direct',
      name: conversation.name,
      avatarUrl: conversation.avatarUrl,
      departmentId: conversation.departmentId,
      ownerId: conversation.ownerId,
      memberCount,
      lastMessage: conversation.lastMessage,
      unreadCount: 0,
      mutedBy: conversation.mutedBy || [],
      lastMessageAt: conversation.lastMessageAt,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      otherUser: {
        id: otherUserId,
        username: user?.username ?? 'Unknown',
        fullName: user?.fullName ?? 'Unknown User',
        avatarUrl: user?.avatarUrl ?? null,
        position: user?.position ?? '',
        department: user?.department ?? null,
      },
    };
  }
}
