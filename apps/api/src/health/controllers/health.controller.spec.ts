import { HealthController } from './health.controller.ts';

describe('HealthController', () => {
  it('reports the process as live', () => {
    expect(new HealthController().live()).toEqual({ status: 'ok' });
  });
});
