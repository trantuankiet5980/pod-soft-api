import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type ChatTicketDocument = HydratedDocument<ChatTicket>;

@Schema({ collection: 'chat_tickets', timestamps: false })
export class ChatTicket {
  @Prop({ type: String, required: true, unique: true })
  ticket: string;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true })
  user: any;

  @Prop({ type: Date, default: Date.now, expires: 30 }) // expires in 30 seconds
  createdAt: Date;
}

export const ChatTicketSchema = SchemaFactory.createForClass(ChatTicket);
