
import { Controller, Get, Param } from '@nestjs/common';
import { UsersService } from './users.service';
import { ObjectIdPipe } from '../../common/pipes/object-id.pipe';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  findMe(@CurrentUser() user: { id: string }) {
    return this.usersService.findOne(user.id);
  }

  @Get(':id')
  findOne(@Param('id', ObjectIdPipe) id: string) {
    return this.usersService.findOne(id);
  }
}
