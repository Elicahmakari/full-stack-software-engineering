import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Store, StoreDocument } from '../schemas/store.schema';
import { Product, ProductDocument } from '../schemas/product.schema';

import { CreateStoreDto } from '../dto/create-store.dto';
import { UpdateStoreDto } from '../dto/update-store.dto';

import { CommunitiesService } from '../../../core/communities/communities.service';

@Injectable()
export class StoresService {
  constructor(
    @InjectModel(Store.name)
    private readonly storeModel: Model<StoreDocument>,

    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,

    private readonly communitiesService: CommunitiesService,
  ) {}

  async create(dto: CreateStoreDto, userId: string) {
    if (!Types.ObjectId.isValid(dto.community)) {
      throw new BadRequestException('Invalid community ID');
    }

    const community = await this.communitiesService.findOne(dto.community);

    const isMember = await this.communitiesService.isMember(
      community._id.toString(),
      userId,
    );

    if (!isMember) {
      throw new ForbiddenException(
        'You must be a community member to create a store',
      );
    }

    return this.storeModel.create({
      owner: new Types.ObjectId(userId),
      community: community._id,
      name: dto.name,
    });
  }

  async findAll() {
    return this.storeModel.find().sort({ createdAt: -1 }).exec();
  }

  async findMine(userId: string) {
    return this.storeModel
      .find({ owner: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid store ID');
    }

    const store = await this.storeModel.findById(id).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return store;
  }

  async update(id: string, dto: UpdateStoreDto, userId: string) {
    const store = await this.findOne(id);

    if (store.owner.toString() !== userId) {
      throw new ForbiddenException('Only the store owner can update this store');
    }

    return this.storeModel
      .findByIdAndUpdate(
        id,
        { $set: dto },
        { new: true, runValidators: true },
      )
      .exec();
  }

  async remove(id: string, userId: string) {
    const store = await this.findOne(id);

    if (store.owner.toString() !== userId) {
      throw new ForbiddenException('Only the store owner can delete this store');
    }

    const productCount = await this.productModel.countDocuments({
      store: store._id,
    });

    if (productCount > 0) {
      throw new ConflictException(
        'Delete all products in this store before deleting the store',
      );
    }

    await this.storeModel.findByIdAndDelete(id).exec();

    return { message: 'Store deleted successfully' };
  }
}