import { Module } from '@nestjs/common';
import { DiscordModule } from '@/connectors/discord/index.ts';
import { GithubModule } from '@/connectors/github/index.ts';

/** Every real service, imported once by the API and once by the worker. */
@Module({
  imports: [GithubModule, DiscordModule],
})
export class ConnectorsModule {}
