import {
  RUN_ERROR_MAX_LENGTH,
  RUN_INTERNAL_ERROR_MESSAGE,
} from '@/workflows/runs/constants/runs.constants.ts';
import {
  failureMessage,
  RunError,
} from '@/workflows/runs/services/helpers/failure.helper.ts';

describe('failureMessage', () => {
  it('keeps the message of a run error', () => {
    expect(failureMessage(new RunError('reaction refused'))).toBe(
      'reaction refused',
    );
  });

  it('hides the message of any other error behind the internal error text', () => {
    const leak = new Error(
      'Invalid `prisma.workflowRun.update()` invocation in /app/src/runs.ts:12',
    );

    expect(failureMessage(leak)).toBe(RUN_INTERNAL_ERROR_MESSAGE);
  });

  it('hides a thrown value that is not an error behind the internal error text', () => {
    expect(failureMessage('timeout')).toBe(RUN_INTERNAL_ERROR_MESSAGE);
  });

  it('drops the null characters the database refuses', () => {
    expect(failureMessage(new RunError('a\u0000b\u0000'))).toBe('ab');
  });

  it('keeps a message of the maximum length whole', () => {
    const message = 'k'.repeat(RUN_ERROR_MAX_LENGTH);

    expect(failureMessage(new RunError(message))).toBe(message);
  });

  it('keeps the start of a longer message and drops its end', () => {
    const kept = 'k'.repeat(RUN_ERROR_MAX_LENGTH);

    expect(failureMessage(new RunError(`${kept}dropped`))).toBe(kept);
  });
});
