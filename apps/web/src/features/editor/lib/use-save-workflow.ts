import { useState } from 'react';
import type { AuthError } from '@/features/auth/lib/auth-errors';
import { useSignedInCall } from '@/features/auth/lib/use-signed-in-call';
import {
  type PlacedProblem,
  placeProblems,
} from '@/features/editor/lib/problems';
import { useRouter } from '@/i18n/navigation';
import {
  type LibraryCreateBody,
  libraryCreate,
  type libraryCreateResponse,
  libraryUpdate,
  type libraryUpdateResponse,
} from '@/lib/api-client';
import { DASHBOARD_PATH } from '@/lib/routes';

type SaveResponse = libraryCreateResponse | libraryUpdateResponse;

export function useSaveWorkflow(workflowId: string | null) {
  const call = useSignedInCall();
  const router = useRouter();
  const [problems, setProblems] = useState<PlacedProblem[]>([]);
  const [error, setError] = useState<AuthError | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function save(workflow: LibraryCreateBody) {
    setProblems([]);
    setError(null);
    setIsPending(true);
    const outcome = await call<SaveResponse>((options) =>
      workflowId
        ? libraryUpdate(workflowId, workflow, options)
        : libraryCreate(workflow, options),
    );
    if ('data' in outcome) {
      router.push(DASHBOARD_PATH);
      return;
    }
    setIsPending(false);
    if ('signedOut' in outcome) return;
    if (outcome.problems.length === 0) setError(outcome.error);
    setProblems(placeProblems(outcome.problems, workflow.definition));
  }

  return { problems, error, isPending, save };
}
