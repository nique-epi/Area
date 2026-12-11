import {
  BadRequestException,
  HttpStatus,
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';

type Issues = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0];

/** One reason a request is refused, with the place it was found. */
export type RequestProblem = { path: string; message: string };

/** Turns the issues of a schema into problems whose path joins its keys with dots. */
export function requestProblems(issues: Issues): RequestProblem[] {
  return issues.map(({ path = [], message }) => ({
    path: path
      .map((segment) =>
        String(typeof segment === 'object' ? segment.key : segment),
      )
      .join('.'),
    message,
  }));
}

/** Answers 400 with a message and every reason the request is refused. */
export class ProblemsException extends BadRequestException {
  constructor(
    message: string,
    readonly problems: RequestProblem[],
  ) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      message,
      problems,
    });
  }
}

export const createValidationPipe = (): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new ProblemsException('the request is invalid', requestProblems(issues)),
  });
