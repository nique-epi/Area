import { RUN_ERROR_MAX_LENGTH } from '@/workflows/runs/constants/runs.constants.ts';
import { failureMessage } from '@/workflows/runs/services/helpers/failure.helper.ts';

describe('failureMessage', () => {
  it('keeps the message of an error', () => {
    expect(failureMessage(new Error('reaction refused'))).toBe(
      'reaction refused',
    );
  });

  it('writes a thrown value that is not an error as text', () => {
    expect(failureMessage('timeout')).toBe('timeout');
  });

  it('keeps a message of the maximum length whole', () => {
    const message = 'x'.repeat(RUN_ERROR_MAX_LENGTH);

    expect(failureMessage(new Error(message))).toBe(message);
  });

  it('cuts a message one character too long to the maximum length', () => {
    const message = 'x'.repeat(RUN_ERROR_MAX_LENGTH + 1);

    expect(failureMessage(new Error(message))).toHaveLength(
      RUN_ERROR_MAX_LENGTH,
    );
  });
});
