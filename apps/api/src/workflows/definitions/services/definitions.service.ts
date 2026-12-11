import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import { RegistryService } from '@/connectors/registry/index.ts';
import type {
  DefinitionProblem,
  WorkflowDefinition,
} from '@/workflows/definitions/models/workflow-definition.model.ts';
import {
  definitionProblems,
  shapeProblems,
} from '@/workflows/definitions/services/helpers/definition.helper.ts';
import { workflowDefinitionSchema } from '@/workflows/definitions/validators/workflow-definition.schema.ts';

/** Answers 400 with every reason a workflow definition is refused. */
export class InvalidDefinitionException extends BadRequestException {
  constructor(readonly problems: DefinitionProblem[]) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message: 'the workflow definition is invalid',
      problems,
    });
  }
}

/** Checks a workflow definition against its shape, its graph and the catalogue. */
@Injectable()
export class DefinitionsService {
  constructor(private readonly registry: RegistryService) {}

  parse(input: unknown): WorkflowDefinition {
    const parsed = workflowDefinitionSchema.safeParse(input);
    if (!parsed.success) {
      throw new InvalidDefinitionException(shapeProblems(parsed.error.issues));
    }
    const problems = definitionProblems(
      parsed.data,
      this.registry.definitions(),
    );
    if (problems.length > 0) {
      throw new InvalidDefinitionException(problems);
    }
    return parsed.data;
  }
}
