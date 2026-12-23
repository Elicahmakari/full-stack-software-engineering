import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Product, ProductDocument } from '../schemas/product.schema';
import { Store, StoreDocument } from '../schemas/store.schema';

import { CreateProductDto } from '../dto/create-product.dto';
import { UpdateProductDto } from '../dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly productModel: Model<ProductDocument>,

    @InjectModel(Store.name)
    private readonly storeModel: Model<StoreDocument>,
  ) {}

  async create(
    storeId: string,
    dto: CreateProductDto,
    userId: string,
  ) {
    if (!Types.ObjectId.isValid(storeId)) {
      throw new BadRequestException('Invalid store ID');
    }

    const store = await this.storeModel.findById(storeId).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (store.owner.toString() !== userId) {
      throw new ForbiddenException(
        'Only the store owner can add products',
      );
    }

    return this.productModel.create({
      store: store._id,
      title: dto.title,
      description: dto.description,
      priceCents: dto.priceCents,
      stock: dto.stock,
      active: true,
    });
  }

  async findAll(search?: string) {
    const filter: Record<string, unknown> = {
      active: true,
    };

    if (search?.trim()) {
      filter.$text = { $search: search.trim() };
    }

    return this.productModel
      .find(filter)
      .populate('store', 'name')
      .sort({ createdAt: -1 })
      .exec();
  }

  async findByStore(storeId: string) {
    if (!Types.ObjectId.isValid(storeId)) {
      throw new BadRequestException('Invalid store ID');
    }

    const store = await this.storeModel.findById(storeId).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    return this.productModel
      .find({ store: store._id, active: true })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findMine(storeId: string, userId: string) {
    const store = await this.storeModel.findById(storeId).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (store.owner.toString() !== userId) {
      throw new ForbiddenException(
        'Only the store owner can view these products',
      );
    }

    return this.productModel
      .find({ store: store._id })
      .sort({ createdAt: -1 })
      .exec();
  }

  async update(
    productId: string,
    dto: UpdateProductDto,
    userId: string,
  ) {
    if (!Types.ObjectId.isValid(productId)) {
      throw new BadRequestException('Invalid product ID');
    }

    const product = await this.productModel.findById(productId).exec();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const store = await this.storeModel.findById(product.store).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (store.owner.toString() !== userId) {
      throw new ForbiddenException(
        'Only the store owner can update this product',
      );
    }

    return this.productModel
      .findByIdAndUpdate(
        productId,
        { $set: dto },
        { new: true, runValidators: true },
      )
      .exec();
  }

  async remove(productId: string, userId: string) {
    if (!Types.ObjectId.isValid(productId)) {
      throw new BadRequestException('Invalid product ID');
    }

    const product = await this.productModel.findById(productId).exec();

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const store = await this.storeModel.findById(product.store).exec();

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    if (store.owner.toString() !== userId) {
      throw new ForbiddenException(
        'Only the store owner can delete this product',
      );
    }

    await this.productModel.findByIdAndDelete(productId).exec();

    return { message: 'Product deleted successfully' };
  }
}