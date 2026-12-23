
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ _id: false })
export class Profile {
  @Prop()
  bio?: string;

  @Prop()
  location?: string;

  @Prop()
  avatarUrl?: string;
}

export const ProfileSchema = SchemaFactory.createForClass(Profile);

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  })
  email: string;

  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ select: false })
  refreshTokenHash?: string;

  @Prop({ type: ProfileSchema, default: () => ({}) })
  profile: Profile;

  @Prop({ type: [String], default: [] })
  skills: string[];

  @Prop({ default: 'member' })
  role: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
