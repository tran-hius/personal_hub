import type { ListAuditLogsQuery } from '@personal-hub/shared';
import type { Response } from 'express';
import type { AuditService } from '../services/audit.service.ts';
import type { DeviceSessionService } from '../services/device-session.service.ts';

/** Nhật ký và các thiết bị đang đăng nhập. */
export class ActivityController {
  readonly #audit: AuditService;
  readonly #deviceSessions: DeviceSessionService;

  constructor(audit: AuditService, deviceSessions: DeviceSessionService) {
    this.#audit = audit;
    this.#deviceSessions = deviceSessions;
  }

  async listAuditLogs(query: ListAuditLogsQuery, res: Response): Promise<void> {
    const { items, total } = await this.#audit.list(query);
    res.json({ data: items, meta: { page: query.page, pageSize: query.pageSize, total } });
  }

  async listSessions(currentId: string | null, res: Response): Promise<void> {
    res.json({ data: await this.#deviceSessions.list(currentId) });
  }

  async revokeSession(id: string, res: Response): Promise<void> {
    await this.#deviceSessions.revoke(id);
    res.status(204).end();
  }

  async revokeOtherSessions(currentId: string | null, res: Response): Promise<void> {
    await this.#deviceSessions.revokeOthers(currentId);
    res.status(204).end();
  }
}
