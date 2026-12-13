import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import {
  type WorkflowDefinition,
  workflowDefinitionSchema,
} from '@/workflows/definitions/index.ts';
import { WORKFLOW_NAME_MAX_LENGTH } from '@/workflows/library/constants/library.constants.ts';
import {
  decodeRunCursor,
  RUN_PAGE_DEFAULT_LIMIT,
  RUN_PAGE_MAX_LIMIT,
  WorkflowRunStatus,
} from '@/workflows/runs/index.ts';

const name = z.string().trim().min(1).max(WORKFLOW_NAME_MAX_LENGTH);

/** Body of POST /workflows. */
export const createWorkflowSchema = z.strictObject({
  name,
  definition: workflowDefinitionSchema,
  enabled: z.boolean().optional(),
});

/** Body of PATCH /workflows/:id: the fields to change. */
export const updateWorkflowSchema = z.strictObject({
  name: name.optional(),
  definition: workflowDefinitionSchema.optional(),
  enabled: z.boolean().optional(),
});

export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;

/** A workflow, as its owner reads it. */
export class WorkflowDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ maxLength: WORKFLOW_NAME_MAX_LENGTH })
  name!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    description:
      'The nodes of the workflow, as docs/workflows/README.md describes them',
  })
  definition!: WorkflowDefinition;

  @ApiProperty({ description: 'Whether the trigger is watched' })
  enabled!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}

/** One reason a request is refused. */
export class ProblemDto {
  @ApiProperty({ example: 'definition.nodes.1.parameters.text' })
  path!: string;

  @ApiProperty({ example: '"trigger" does not publish "author"' })
  message!: string;
}

/** Body of GET /workflows. */
export class WorkflowListDto {
  @ApiProperty({ type: [WorkflowDto] })
  workflows!: WorkflowDto[];
}

/** Body of a 400 answer. */
export class InvalidRequestDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'Bad Request' })
  error!: string;

  @ApiProperty({ example: 'the workflow definition is invalid' })
  message!: string;

  @ApiProperty({ type: [ProblemDto] })
  problems!: ProblemDto[];
}

/** Query of GET /workflows/:id/runs. */
export const runPageSchema = z.strictObject({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(RUN_PAGE_MAX_LIMIT)
    .default(RUN_PAGE_DEFAULT_LIMIT),
  cursor: z
    .string()
    .transform((token, context) => {
      const cursor = decodeRunCursor(token);
      if (!cursor) {
        context.addIssue({
          code: 'custom',
          message: 'not a cursor of this list',
        });
        return z.NEVER;
      }
      return cursor;
    })
    .optional(),
});

export type RunPageInput = z.infer<typeof runPageSchema>;

/** One run of a workflow, as its owner reads it. */
export class WorkflowRunDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: WorkflowRunStatus, enumName: 'WorkflowRunStatus' })
  status!: WorkflowRunStatus;

  @ApiProperty({ type: String, format: 'date-time' })
  startedAt!: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  endedAt!: Date | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Why the run failed, when it did',
  })
  error!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Id of the node of the definition the run stopped on, when one is to blame',
  })
  failedNodeId!: string | null;
}

/** Body of GET /workflows/:id/runs. */
export class WorkflowRunListDto {
  @ApiProperty({ type: [WorkflowRunDto] })
  runs!: WorkflowRunDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'Pass it as cursor to read the next, older runs; null on the last page',
  })
  nextCursor!: string | null;
}

/** Body of the 400 answered to an id that is not a UUID. */
export class InvalidIdDto {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({ example: 'Bad Request' })
  error!: string;

  @ApiProperty({ example: 'Validation failed (uuid is expected)' })
  message!: string;
}
