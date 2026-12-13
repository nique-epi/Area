import { Module } from '@nestjs/common';
import { ConnectionsModule } from '@/connections/index.ts';
import { GithubClient } from '@/connectors/github/clients/github.client.ts';
import { GithubConnector } from '@/connectors/github/services/github.connector.ts';

/** The GitHub service: its connector and the client of its REST API. */
@Module({
  imports: [ConnectionsModule],
  providers: [GithubConnector, GithubClient],
})
export class GithubModule {}
