/**
 * PlotPin Audit Log Service
 * Persists immutable audit trail records for compliance, governance, and traceability.
 */

import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export interface RecordAuditParams {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}

export class AuditService {
  private static instance: AuditService;

  private constructor() {}

  public static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  /**
   * Records an audit log entry in the database.
   * Can accept an existing Prisma transaction client if participating in a transaction.
   */
  public async log(
    params: RecordAuditParams,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<void> {
    try {
      await txClient.auditLog.create({
        data: {
          actorId: params.actorId || null,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          metadata: params.metadata || Prisma.JsonNull,
        },
      });
    } catch (error) {
      console.error(`[AUDIT-LOG] Failed to record audit log for action: ${params.action}`, error);
    }
  }
}

export const auditService = AuditService.getInstance();
