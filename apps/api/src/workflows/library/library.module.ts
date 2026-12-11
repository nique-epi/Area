import { Module } from '@nestjs/common';
import { DefinitionsModule } from '@/workflows/definitions/index.ts';
import { LibraryController } from '@/workflows/library/controllers/library.controller.ts';
import { WorkflowRepo } from '@/workflows/library/repos/workflow.repo.ts';
import { LibraryService } from '@/workflows/library/services/library.service.ts';
import { PollingModule } from '@/workflows/polling/index.ts';
import { RunsModule } from '@/workflows/runs/index.ts';

@Module({
  imports: [DefinitionsModule, PollingModule, RunsModule],
  controllers: [LibraryController],
  providers: [WorkflowRepo, LibraryService],
})
export class LibraryModule {}
