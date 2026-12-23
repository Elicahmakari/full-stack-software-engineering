
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  Membership,
  MembershipDocument,
} from '../../core/communities/schemas/membership.schema';
import { COMMUNITY_ROLES_KEY } from '../decorators/community-roles.decorator';

@Injectable()
export class CommunityRolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,

    @InjectModel(Membership.name)
    private readonly membershipModel: Model<MembershipDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      COMMUNITY_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const communityId = request.params.id;

    if (!user?.id || !communityId || !Types.ObjectId.isValid(communityId)) {
      throw new ForbiddenException('Access denied');
    }

    const membership = await this.membershipModel.findOne({
      userId: new Types.ObjectId(user.id),
      communityId: new Types.ObjectId(communityId),
    }).exec();

    if (!membership) {
      throw new NotFoundException('Community membership not found');
    }

    if (!requiredRoles.includes(membership.role)) {
      throw new ForbiddenException(
        'You do not have permission to perform this action',
      );
    }

    return true;
  }
}
