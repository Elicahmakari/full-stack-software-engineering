
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { EventsController } from './events.controller';
import { EventsService } from './events.service';

import {
  Event,
  EventSchema,
} from './schemas/event.schema';

import { CommunitiesModule } from '../../core/communities/communities.module';
import { UsersModule } from '../../core/users/users.module';
import { AuditModule } from '../../core/audit/audit.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Event.name,
        schema: EventSchema,
      },
    ]),
    CommunitiesModule,
    UsersModule,
    AuditModule,
  ],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
