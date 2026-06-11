import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ConversationDocument = HydratedDocument<Conversation>;

@Schema({ collection: 'conversations', timestamps: true })
export class Conversation {
  _id: Types.ObjectId;

  @Prop({ type: [Number], required: true, index: true })
  participants: number[]; // For direct and group chats. For department/allCompany, might be empty.

  @Prop({ type: String, enum: ['direct', 'group', 'department', 'allCompany'], default: 'direct' })
  type: string;

  @Prop({ type: String, required: false })
  name?: string;

  @Prop({ type: String, required: false })
  avatarUrl?: string;

  @Prop({ type: Number, required: false })
  departmentId?: number;

  @Prop({ type: Number, required: false })
  ownerId?: number;

  @Prop({
    type: {
      content: { type: String },
      senderId: { type: Number },
      createdAt: { type: Date },
    },
    default: null,
    _id: false,
  })
  lastMessage: { content: string; senderId: number; createdAt: Date } | null;

  @Prop({ type: Date, default: Date.now, index: true })
  lastMessageAt: Date;

  @Prop({ type: [Number], default: [] })
  mutedBy: number[];

  @Prop({
    type: [{
      messageId: { type: Types.ObjectId },
      senderId: { type: Number },
      content: { type: String },
      type: { type: String, enum: ['text', 'image', 'file', 'video'], default: 'text' },
      createdAt: { type: Date },
      pinnedAt: { type: Date, default: Date.now }
    }],
    default: [],
    _id: false
  })
  pinnedMessages: Array<{
    messageId: string;
    senderId: number;
    content: string;
    type: string;
    createdAt: Date;
    pinnedAt: Date;
  }>;

  @Prop({ type: [Number], default: [] })
  deletedBy: number[];

  createdAt: Date;
  updatedAt: Date;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
