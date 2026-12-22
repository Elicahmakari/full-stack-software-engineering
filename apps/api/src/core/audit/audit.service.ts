
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  AuditLog,
  AuditLogDocument,
} from './schemas/audit-log.schema';

@Injectable()
export class AuditService {
  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
  ) {}

  async record(
    actorId: string,
    action: string,
    target: string,
    meta: Record<string, unknown> = {},
  ) {
    return this.auditModel.create({
      actorId: new Types.ObjectId(actorId),
      action,
      target,
      meta,
    });
  }
}
