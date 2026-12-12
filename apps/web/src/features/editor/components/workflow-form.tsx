'use client';

import { Accessibility, PointerSensor } from '@dnd-kit/dom';
import { move } from '@dnd-kit/helpers';
import { DragDropProvider } from '@dnd-kit/react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { Notice } from '@/components/notice';
import { TextField } from '@/components/text-field';
import { TextLink } from '@/components/text-link';
import { AuthErrorNotice } from '@/features/auth/components/auth-error-notice';
import { ConditionFields } from '@/features/editor/components/condition-fields';
import {
  type MoveDirection,
  moveButtonId,
  ReactionCard,
  reactionTitleId,
} from '@/features/editor/components/reaction-card';
import {
  addButtonId,
  ReactionList,
} from '@/features/editor/components/reaction-list';
import { ServerMessage } from '@/features/editor/components/server-message';
import { StepFields } from '@/features/editor/components/step-fields';
import {
  addCondition,
  addStep,
  type Branch,
  branchesOf,
  changeCondition,
  chooseNode,
  compareWith,
  type Draft,
  definitionFrom,
  moveStep,
  reactionsOf,
  removeCondition,
  removeStep,
  type Step,
  setParameter,
  valuesBeforeCondition,
} from '@/features/editor/lib/draft';
import {
  nameProblem,
  nodeProblems,
  workflowProblems,
} from '@/features/editor/lib/problems';
import { useSaveWorkflow } from '@/features/editor/lib/use-save-workflow';
import type { CatalogServiceDto } from '@/lib/api-client';
import { DASHBOARD_PATH } from '@/lib/routes';

const NAME_MAX_LENGTH = 100;

const CONDITION_TITLE_ID = 'condition-title';

const ADD_CONDITION_ID = 'add-condition';

const SAVE_ID = 'save-workflow';

const OFFSETS = { up: -1, down: 1 } as const;

type WorkflowFormProps = {
  workflowId: string | null;
  initialName: string;
  initialDraft: Draft;
  services: CatalogServiceDto[];
};

export function WorkflowForm({
  workflowId,
  initialName,
  initialDraft,
  services,
}: WorkflowFormProps) {
  const t = useTranslations('Editor');
  const [name, setName] = useState(initialName);
  const [draft, setDraft] = useState(initialDraft);
  const [announcement, setAnnouncement] = useState('');
  const stepsBeforeDrag = useRef(draft.steps);
  const focusNext = useRef<string | null>(null);
  const { problems, error, isPending, save } = useSaveWorkflow(workflowId);

  useEffect(() => {
    if (isPending || !focusNext.current) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const reactions = reactionsOf(draft);
  const nameOf = (source: Step) =>
    source === draft.trigger
      ? t('trigger')
      : t('reaction', { number: reactions.indexOf(source) + 1 });
  const titleOf = (branch: Branch) =>
    t(draft.condition ? `branches.${branch}` : 'branches.only');
  const refusedName = nameProblem(problems);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    focusNext.current = SAVE_ID;
    save({ name, definition: definitionFrom(draft, services) });
  }

  function moveReaction(step: Step, direction: MoveDirection) {
    const moved = moveStep(draft, step.id, OFFSETS[direction]);
    if (moved === draft) return;
    const branch = branchesOf(moved).find((candidate) =>
      moved.steps[candidate].includes(step),
    );
    setDraft(moved);
    setAnnouncement(
      t('moved', {
        number: reactionsOf(moved).indexOf(step) + 1,
        branch: titleOf(branch ?? 'before'),
      }),
    );
    focusNext.current = moveButtonId(step.id, direction);
  }

  function addReaction(branch: Branch) {
    const added = addStep(draft, branch);
    const step = added.steps[branch].at(-1);
    setDraft(added);
    if (step) focusNext.current = reactionTitleId(step.id);
  }

  function toggleCondition() {
    setDraft(draft.condition ? removeCondition(draft) : addCondition(draft));
    focusNext.current = draft.condition ? ADD_CONDITION_ID : CONDITION_TITLE_ID;
  }

  function removeReaction(step: Step, branch: Branch) {
    setDraft(removeStep(draft, step.id));
    focusNext.current = addButtonId(branch);
  }

  function reactionList(branch: Branch) {
    const steps = draft.steps[branch];
    return (
      <ReactionList
        key={branch}
        branch={branch}
        title={titleOf(branch)}
        isEmpty={steps.length === 0}
        onAdd={() => addReaction(branch)}
      >
        {steps.map((step, index) => (
          <ReactionCard
            key={step.id}
            step={step}
            branch={branch}
            index={index}
            number={reactions.indexOf(step) + 1}
            canMove={{
              up: moveStep(draft, step.id, OFFSETS.up) !== draft,
              down: moveStep(draft, step.id, OFFSETS.down) !== draft,
            }}
            onMove={(direction) => moveReaction(step, direction)}
            onRemove={() => removeReaction(step, branch)}
          >
            <StepFields
              kind="reactions"
              step={step}
              services={services}
              problems={nodeProblems(problems, step.id)}
              onChoose={(service, node) =>
                setDraft(chooseNode(draft, step, service, node))
              }
              onWrite={(parameter, text) =>
                setDraft(setParameter(draft, step, parameter, text))
              }
            />
          </ReactionCard>
        ))}
      </ReactionList>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6">
      <TextField
        label={t('name')}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={NAME_MAX_LENGTH}
        required
        error={
          refusedName ? (
            <ServerMessage message={refusedName.message} />
          ) : undefined
        }
      />
      <section
        aria-labelledby="trigger-title"
        className="grid gap-4 rounded-lg border border-border bg-background p-4"
      >
        <h2 id="trigger-title" className="font-semibold text-lg">
          {t('trigger')}
        </h2>
        <StepFields
          kind="actions"
          step={draft.trigger}
          services={services}
          problems={nodeProblems(problems, draft.trigger.id)}
          onChoose={(service, node) =>
            setDraft(chooseNode(draft, draft.trigger, service, node))
          }
          onWrite={(parameter, text) =>
            setDraft(setParameter(draft, draft.trigger, parameter, text))
          }
        />
      </section>
      <DragDropProvider
        sensors={[PointerSensor]}
        plugins={(defaults) =>
          defaults.filter((plugin) => plugin !== Accessibility)
        }
        onDragStart={() => {
          stepsBeforeDrag.current = draft.steps;
        }}
        onDragOver={(event) =>
          setDraft((current) => ({
            ...current,
            steps: move(current.steps, event),
          }))
        }
        onDragEnd={({ canceled }) => {
          if (!canceled) return;
          setDraft((current) => ({
            ...current,
            steps: stepsBeforeDrag.current,
          }));
        }}
      >
        {reactionList('before')}
        {draft.condition ? (
          <>
            <section
              aria-labelledby={CONDITION_TITLE_ID}
              className="grid gap-4 rounded-lg border border-border bg-background p-4"
            >
              <div className="flex items-center justify-between">
                <h2
                  id={CONDITION_TITLE_ID}
                  tabIndex={-1}
                  className="font-semibold text-lg outline-none"
                >
                  {t('condition.title')}
                </h2>
                <IconButton
                  icon="remove"
                  label={t('condition.remove')}
                  onClick={toggleCondition}
                />
              </div>
              <ConditionFields
                condition={draft.condition}
                values={valuesBeforeCondition(draft, services)}
                nameOf={nameOf}
                problems={nodeProblems(problems, draft.condition.id)}
                onCompareWith={(value) => setDraft(compareWith(draft, value))}
                onChange={(change) => setDraft(changeCondition(draft, change))}
              />
            </section>
            <div className="grid gap-6 md:grid-cols-2">
              {reactionList('yes')}
              {reactionList('no')}
            </div>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="justify-self-start"
            id={ADD_CONDITION_ID}
            onClick={toggleCondition}
          >
            {t('condition.add')}
          </Button>
        )}
      </DragDropProvider>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {problems.length > 0 ? (
        <Notice tone="error">
          <p>{t('refused')}</p>
          {workflowProblems(problems).map(({ field, message }) => (
            <p key={`${field} ${message}`} lang="en">
              {message}
            </p>
          ))}
        </Notice>
      ) : null}
      <AuthErrorNotice error={error} />
      <div className="flex items-center gap-6">
        <Button id={SAVE_ID} type="submit" isPending={isPending}>
          {t('save')}
        </Button>
        <TextLink href={DASHBOARD_PATH}>{t('cancel')}</TextLink>
      </div>
    </form>
  );
}
