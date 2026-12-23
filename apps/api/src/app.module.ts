
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import {
  ConfigModule,
  ConfigService,
  ConditionalModule,
} from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { CommunitiesModule } from './core/communities/communities.module';
import { UsersModule } from './core/users/users.module';
import { AuthModule } from './core/auth/auth.module';
import { NotificationsModule } from './core/notifications/notifications.module';
import { AuditModule } from './core/audit/audit.module';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

import { EventsModule } from './modules/events/events.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    EventEmitterModule.forRoot(),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
    }),

    AuthModule,
    CommunitiesModule,
    UsersModule,
    NotificationsModule,
    AuditModule,

    ConditionalModule.registerWhen(
      EventsModule,
      (env: NodeJS.ProcessEnv) =>
        (env.ENABLED_MODULES || '')
          .split(',')
          .map((moduleId) => moduleId.trim())
          .includes('events'),
    ),

    ConditionalModule.registerWhen(
      MarketplaceModule,
      (env: NodeJS.ProcessEnv) =>
        (env.ENABLED_MODULES || '')
          .split(',')
          .map((moduleId) => moduleId.trim())
          .includes('marketplace'),
    ),
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
