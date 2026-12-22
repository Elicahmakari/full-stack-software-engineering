
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { CommunitiesController } from './communities.controller';
import { CommunitiesService } from './communities.service';

import {
  Community,
  CommunitySchema,
} from './schemas/community.schema';

import {
  Membership,
  MembershipSchema,
} from './schemas/membership.schema';

import { CommunityRolesGuard } from '../../common/guards/community-roles.guard';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Community.name, schema: CommunitySchema },
      { name: Membership.name, schema: MembershipSchema },
    ]),
  ],
  controllers: [CommunitiesController],
  providers: [
    CommunitiesService,
    CommunityRolesGuard,
  ],
  exports: [CommunitiesService],
})
export class CommunitiesModule {}
