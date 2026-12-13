import { Injectable } from '@nestjs/common';

/** Executes the nodes of one run. It does nothing yet: no node is walked. */
@Injectable()
export class ExecutorService {
  run(): Promise<void> {
    return Promise.resolve();
  }
}
