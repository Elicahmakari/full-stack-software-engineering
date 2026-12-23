
import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { ObjectIdPipe } from '../../common/pipes/object-id.pipe';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  findMe(@CurrentUser() user: { id: string }) {
    return this.usersService.findOne(user.id);
  }

  @Patch('me')
  updateMe(
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Get(':id')
  findOne(@Param('id', ObjectIdPipe) id: string) {
    return this.usersService.findOne(id);
  }
}
