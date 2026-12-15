import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { Session, type UserSession } from '@thallesp/nestjs-better-auth';
import type { Response } from 'express';
import { SESSION_COOKIE_SECURITY } from '@/auth/constants/auth.constants.ts';
import type { Auth } from '@/auth/index.ts';
import type { WorkflowDefinition } from '@/workflows/definitions/index.ts';
import { WORKFLOWS_PATH } from '@/workflows/library/constants/library.constants.ts';
import type { Workflow } from '@/workflows/library/models/workflow.model.ts';
import { LibraryService } from '@/workflows/library/services/library.service.ts';
import {
  type CreateWorkflowInput,
  createWorkflowSchema,
  InvalidIdDto,
  InvalidRequestDto,
  type RunPageInput,
  runPageSchema,
  type UpdateWorkflowInput,
  updateWorkflowSchema,
  WorkflowDto,
  WorkflowListDto,
  WorkflowRunDto,
  WorkflowRunListDto,
} from '@/workflows/library/validators/library.dto.ts';
import {
  encodeRunCursor,
  RUN_PAGE_DEFAULT_LIMIT,
  RUN_PAGE_MAX_LIMIT,
  type WorkflowRun,
} from '@/workflows/runs/index.ts';

const presentRun = ({
  id,
  status,
  startedAt,
  endedAt,
  error,
  failedNodeId,
}: WorkflowRun): WorkflowRunDto => ({
  id,
  status,
  startedAt,
  endedAt,
  error,
  failedNodeId,
});

const present = ({
  id,
  name,
  definition,
  enabled,
  createdAt,
  updatedAt,
}: Workflow): WorkflowDto => ({
  id,
  name,
  definition: definition as WorkflowDefinition,
  enabled,
  createdAt,
  updatedAt,
});

const INVALID_BODY = {
  type: InvalidRequestDto,
  description:
    'The body or its definition is refused; problems says where and why',
};
const BAD_ID = { description: 'The id is not a UUID' };
const UNKNOWN = {
  description: 'No workflow with this id belongs to the signed-in user',
};

/** The workflows of the signed-in user. */
@ApiTags('workflows')
@ApiCookieAuth(SESSION_COOKIE_SECURITY)
@ApiUnauthorizedResponse({ description: 'No valid session' })
@Controller(WORKFLOWS_PATH)
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a workflow' })
  @ApiCreatedResponse({
    type: WorkflowDto,
    headers: {
      Location: {
        description: 'Path of the created workflow',
        schema: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse(INVALID_BODY)
  async create(
    @Session() session: UserSession<Auth>,
    @Body({ schema: createWorkflowSchema }) body: CreateWorkflowInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<WorkflowDto> {
    const workflow = await this.library.create(session.user.id, body);
    response.location(`/${WORKFLOWS_PATH}/${workflow.id}`);
    return present(workflow);
  }

  @Get()
  @ApiOperation({ summary: 'List the workflows of the signed-in user' })
  @ApiOkResponse({ type: WorkflowListDto })
  async list(@Session() session: UserSession<Auth>): Promise<WorkflowListDto> {
    const workflows = await this.library.list(session.user.id);
    return { workflows: workflows.map(present) };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Read one workflow' })
  @ApiOkResponse({ type: WorkflowDto })
  @ApiBadRequestResponse(BAD_ID)
  @ApiNotFoundResponse(UNKNOWN)
  async get(
    @Session() session: UserSession<Auth>,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WorkflowDto> {
    return present(await this.library.get(id, session.user.id));
  }

  @Get(':id/runs')
  @ApiOperation({ summary: 'List the runs of a workflow, newest first' })
  @ApiQuery({
    name: 'limit',
    required: false,
    schema: {
      type: 'integer',
      minimum: 1,
      maximum: RUN_PAGE_MAX_LIMIT,
      default: RUN_PAGE_DEFAULT_LIMIT,
    },
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    type: String,
    description: 'The nextCursor of the previous page',
  })
  @ApiOkResponse({ type: WorkflowRunListDto })
  @ApiExtraModels(InvalidRequestDto, InvalidIdDto)
  @ApiBadRequestResponse({
    description:
      'limit, cursor or a query key is refused, and problems says which; an id that is not a UUID gets a body without problems',
    schema: {
      oneOf: [
        { $ref: getSchemaPath(InvalidRequestDto) },
        { $ref: getSchemaPath(InvalidIdDto) },
      ],
    },
  })
  @ApiNotFoundResponse(UNKNOWN)
  async listRuns(
    @Session() session: UserSession<Auth>,
    @Param('id', ParseUUIDPipe) id: string,
    @Query({ schema: runPageSchema }) query: RunPageInput,
  ): Promise<WorkflowRunListDto> {
    const page = await this.library.listRuns(id, session.user.id, query);
    return {
      runs: page.runs.map(presentRun),
      nextCursor: page.next && encodeRunCursor(page.next),
    };
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change the name, the definition or the state of a workflow',
  })
  @ApiOkResponse({ type: WorkflowDto })
  @ApiBadRequestResponse(INVALID_BODY)
  @ApiNotFoundResponse(UNKNOWN)
  async update(
    @Session() session: UserSession<Auth>,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateWorkflowSchema }) body: UpdateWorkflowInput,
  ): Promise<WorkflowDto> {
    return present(await this.library.update(id, session.user.id, body));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a workflow' })
  @ApiNoContentResponse({ description: 'Deleted, with its runs' })
  @ApiBadRequestResponse(BAD_ID)
  @ApiNotFoundResponse(UNKNOWN)
  async delete(
    @Session() session: UserSession<Auth>,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.library.delete(id, session.user.id);
  }
}
