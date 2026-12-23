import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Model, Types } from 'mongoose';

import {
  Community,
  CommunityDocument,
} from './schemas/community.schema';

import {
  Membership,
  MembershipDocument,
} from './schemas/membership.schema';

import { CreateCommunityDto } from './dto/create-community.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';

@Injectable()
export class CommunitiesService {
  constructor(
    @InjectModel(Community.name)
    private readonly communityModel: Model<CommunityDocument>,

    @InjectModel(Membership.name)
    private readonly membershipModel: Model<MembershipDocument>,

    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(dto: CreateCommunityDto, userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const userExists = await this.membershipModel.db
      .model('User')
      .exists({ _id: userId });

    if (!userExists) {
      throw new NotFoundException('Creator user not found');
    }

    const slug = dto.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    try {
      const community = await this.communityModel.create({
        name: dto.name,
        description: dto.description,
        type: dto.type,
        slug,
      });

      await this.membershipModel.create({
        userId: new Types.ObjectId(userId),
        communityId: community._id,
        role: 'admin',
      });

      return community;
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictException('Community slug already exists');
      }
      throw error;
    }
  }

  async findAll(search?: string) {
    const filter = search
      ? { $text: { $search: search } }
      : {};

    return this.communityModel.find(filter).exec();
  }

  async findOne(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid community ID');
    }

    const community = await this.communityModel.findById(id).exec();

    if (!community) {
      throw new NotFoundException('Community not found');
    }

    return community;
  }

  async update(id: string, dto: UpdateCommunityDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid community ID');
    }

    const updates: Partial<Community> = { ...dto };

    if (dto.name) {
      updates.slug = dto.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }

    try {
      const community = await this.communityModel
        .findByIdAndUpdate(id, updates, {
          new: true,
          runValidators: true,
        })
        .exec();

      if (!community) {
        throw new NotFoundException('Community not found');
      }

      return community;
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictException('Community slug already exists');
      }
      throw error;
    }
  }

  async addMember(communityId: string, dto: AddMemberDto) {
    if (!Types.ObjectId.isValid(communityId)) {
      throw new BadRequestException('Invalid community ID');
    }

    if (!Types.ObjectId.isValid(dto.userId)) {
      throw new BadRequestException('Invalid user ID');
    }

    const community = await this.communityModel.findById(communityId);

    if (!community) {
      throw new NotFoundException('Community not found');
    }

    const userExists = await this.membershipModel.db
      .model('User')
      .exists({ _id: dto.userId });

    if (!userExists) {
      throw new NotFoundException('User not found');
    }

    try {
      const membership = await this.membershipModel.create({
        userId: new Types.ObjectId(dto.userId),
        communityId: community._id,
        role: 'member',
      });

      const adminMembership = await this.membershipModel
        .findOne({
          communityId: community._id,
          role: 'admin',
        })
        .exec();

      if (
        adminMembership &&
        adminMembership.userId.toString() !== dto.userId
      ) {
        this.eventEmitter.emit('membership.joined', {
          adminUserId: adminMembership.userId.toString(),
          memberUserId: dto.userId,
          communityId: community._id.toString(),
          communityName: community.name,
        });
      }

      return membership;
    } catch (error) {
      if (error?.code === 11000) {
        throw new ConflictException('User is already a member');
      }
      throw error;
    }
  }

  // Check whether a user belongs to a community.
  async isMember(
    communityId: string,
    userId: string,
  ): Promise<boolean> {
    if (
      !Types.ObjectId.isValid(communityId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      return false;
    }

    const membership = await this.membershipModel.exists({
      communityId: new Types.ObjectId(communityId),
      userId: new Types.ObjectId(userId),
    });

    return !!membership;
  }

  // Check whether a user is an administrator of a community.
  async isAdmin(
    communityId: string,
    userId: string,
  ): Promise<boolean> {
    if (
      !Types.ObjectId.isValid(communityId) ||
      !Types.ObjectId.isValid(userId)
    ) {
      return false;
    }

    const membership = await this.membershipModel.exists({
      communityId: new Types.ObjectId(communityId),
      userId: new Types.ObjectId(userId),
      role: 'admin',
    });

    return !!membership;
  }
}