import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MessageDocument = HydratedDocument<Message>;

@Schema({ collection: 'messages', timestamps: true })
export class Message {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Conversation', required: true, index: true })
  conversationId: Types.ObjectId;

  @Prop({ type: Number, required: true, index: true })
  senderId: number; // PostgreSQL user ID

  @Prop({ type: String, default: '' })
  content: string;

  @Prop({ type: String, enum: ['text', 'image', 'file', 'video', 'system'], default: 'text' })
  type: 'text' | 'image' | 'file' | 'video' | 'system';

  @Prop({
    type: [{
      url: String,
      publicId: String,
      name: String,
      size: Number,
      type: { type: String },
    }],
    default: [],
    _id: false,
  })
  attachments: Array<{
    url: string;
    publicId: string;
    name: string;
    size: number;
    type: string;
  }>;

  @Prop({ type: Boolean, default: false })
  isDeleted: boolean;

  @Prop({
    type: [{
      emoji: String,
      userId: Number,
    }],
    default: [],
    _id: false,
  })
  reactions: Array<{ emoji: string; userId: number }>;

  @Prop({ type: Boolean, default: false })
  isEdited: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Message', default: null })
  replyTo: Types.ObjectId | null;

  @Prop({ type: [Number], default: [] })
  readBy: number[];

  @Prop({ type: [Number], default: [] })
  deletedBy: number[];

  createdAt: Date;
  updatedAt: Date;
}

export const MessageSchema = SchemaFactory.createForClass(Message);

// Primary query pattern: load messages for a conversation, newest first
MessageSchema.index({ conversationId: 1, createdAt: -1 });
