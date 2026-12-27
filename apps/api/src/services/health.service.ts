import type { Health } from '@personal-hub/shared';
import type { DatabaseHealth } from '../interfaces/database-health.ts';

export class HealthService {
  readonly #databaseHealth: DatabaseHealth;

  constructor(databaseHealth: DatabaseHealth) {
    this.#databaseHealth = databaseHealth;
  }

  async check(): Promise<Health> {
    return (await this.#databaseHealth.isReachable())
      ? { status: 'ok', database: 'up' }
      : { status: 'degraded', database: 'down' };
  }
}
