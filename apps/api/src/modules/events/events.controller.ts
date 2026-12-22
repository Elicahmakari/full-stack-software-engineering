
import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
} from '@nestjs/common';

import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
  ) {}

  @Get()
  findAll() {
    return this.eventsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateEventDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.eventsService.create(dto, user.id);
  }

  @Post(':id/rsvp')
  rsvp(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.eventsService.rsvp(id, user.id);
  }

  @Delete(':id/rsvp')
  cancelRsvp(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.eventsService.cancelRsvp(id, user.id);
  }

  @Patch(':id/cancel')
  cancelEvent(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.eventsService.cancelEvent(id, user.id);
  }
}
