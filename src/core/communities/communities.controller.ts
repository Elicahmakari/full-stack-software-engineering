
import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Patch,
  UseGuards,
} from '@nestjs/common';

import { CommunitiesService } from './communities.service';
import { CreateCommunityDto } from './dto/create-community.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { UpdateCommunityDto } from './dto/update-community.dto';
import { ObjectIdPipe } from '../../common/pipes/object-id.pipe';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CommunityRoles } from '../../common/decorators/community-roles.decorator';
import { CommunityRolesGuard } from '../../common/guards/community-roles.guard';

@Controller('communities')
export class CommunitiesController {
  constructor(private readonly communitiesService: CommunitiesService) {}

  @Post()
  create(
    @Body() dto: CreateCommunityDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.communitiesService.create(dto, user.id);
  }

  @Get()
  findAll(@Query('search') search?: string) {
    return this.communitiesService.findAll(search);
  }

  @Get(':id')
  findOne(@Param('id', ObjectIdPipe) id: string) {
    return this.communitiesService.findOne(id);
  }

  @Patch(':id')
  @CommunityRoles('admin')
  @UseGuards(CommunityRolesGuard)
  update(
    @Param('id', ObjectIdPipe) id: string,
    @Body() dto: UpdateCommunityDto,
  ) {
    return this.communitiesService.update(id, dto);
  }

  @Post(':id/members')
  addMember(
    @Param('id', ObjectIdPipe) id: string,
    @Body() dto: AddMemberDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.communitiesService.addMember(id, {
      userId: user.id,
    });
  }
}
