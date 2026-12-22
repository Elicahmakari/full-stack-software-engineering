
import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationsService } from '../notifications.service';

@Injectable()
export class MembershipJoinedListener {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent('membership.joined')
  async handleMembershipJoined(payload: {
    adminUserId: string;
    memberUserId: string;
    communityId: string;
    communityName: string;
  }) {
    await this.notificationsService.notify(
      payload.adminUserId,
      'membership.joined',
      'New community member',
      `A new member has joined ${payload.communityName}.`,
      {
        communityId: payload.communityId,
        memberUserId: payload.memberUserId,
        communityName: payload.communityName,
      },
    );
  }
}
