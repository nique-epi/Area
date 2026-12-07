import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('reports the process as live', () => {
    expect(new HealthController().live()).toEqual({ status: 'ok' });
  });
});
