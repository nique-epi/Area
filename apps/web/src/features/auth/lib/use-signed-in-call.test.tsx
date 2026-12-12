import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import { renderAtPath } from '@/test/routed';

type Request = Parameters<ReturnType<typeof useSignedInCall>>[0];

function Caller({
  request,
  onOutcome = () => {},
}: {
  request: Request;
  onOutcome?: (outcome: unknown) => void;
}) {
  const call = useSignedInCall();

  return (
    <button type="button" onClick={async () => onOutcome(await call(request))}>
      Call
    </button>
  );
}

function callRefusedLater() {
  const outcomes: unknown[] = [];
  let refuse = () => {};
  const request: Request = () =>
    new Promise((resolve) => {
      refuse = () => resolve({ status: 401, data: null });
    });
  const view = renderAtPath(
    <Caller
      request={request}
      onOutcome={(outcome) => outcomes.push(outcome)}
    />,
    '/fr/dashboard',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Call' }));
  return { ...view, outcomes, refuse };
}

test('lets the browser send the session cookie to the API', () => {
  const received: RequestInit[] = [];
  const request: Request = async (options) => {
    received.push(options);
    return { status: 200, data: null };
  };
  renderAtPath(<Caller request={request} />, '/fr/dashboard');

  fireEvent.click(screen.getByRole('button', { name: 'Call' }));

  expect(received).toEqual([{ credentials: 'include' }]);
});

test('goes to sign-in when the API refuses the session', async () => {
  const { outcomes, refuse, visits } = callRefusedLater();

  refuse();

  await waitFor(() => expect(outcomes).toEqual([{ signedOut: true }]));
  expect(visits).toEqual(['/fr/sign-in']);
});

test('leaves the next page alone when the refusal comes after the visitor left', async () => {
  const { outcomes, refuse, unmount, visits } = callRefusedLater();

  unmount();
  refuse();

  await waitFor(() => expect(outcomes).toEqual([{ signedOut: true }]));
  expect(visits).toEqual([]);
});
