
import { Module } from '@nestjs/common';
import { CommunitiesModule } from './core/communities/communities.module';

@Module({
  imports: [CommunitiesModule],
})
export class AppModule {}
