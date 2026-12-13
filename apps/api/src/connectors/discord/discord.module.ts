import { Module } from '@nestjs/common';
import { ConnectionsModule } from '@/connections/index.ts';
import { DiscordClient } from '@/connectors/discord/clients/discord.client.ts';
import { DiscordConnector } from '@/connectors/discord/services/discord.connector.ts';

/** The Discord service: its connector and the client of the API the AREA bot calls. */
@Module({
  imports: [ConnectionsModule],
  providers: [DiscordConnector, DiscordClient],
})
export class DiscordModule {}
