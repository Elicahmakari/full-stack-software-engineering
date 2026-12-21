
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    try {
      const user = new this.userModel(createUserDto);
      return await user.save();
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictException('Email address already exists');
      }
      throw error;
    }
  }

  async findOne(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).exec();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async updateProfile(
    id: string,
    dto: UpdateProfileDto,
  ): Promise<UserDocument> {
    const updates: Record<string, unknown> = {};

    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.bio !== undefined) updates['profile.bio'] = dto.bio;
    if (dto.location !== undefined) updates['profile.location'] = dto.location;
    if (dto.avatarUrl !== undefined) {
      updates['profile.avatarUrl'] = dto.avatarUrl;
    }
    if (dto.skills !== undefined) updates.skills = dto.skills;

    try {
      const user = await this.userModel
        .findByIdAndUpdate(
          id,
          { $set: updates },
          { new: true, runValidators: true },
        )
        .exec();

      if (!user) {
        throw new NotFoundException('User not found');
      }

      return user;
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictException('Email address already exists');
      }
      throw error;
    }
  }
}
