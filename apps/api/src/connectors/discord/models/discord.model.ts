/** A channel as Discord describes it; a channel outside any server has no `guild_id`. */
export type DiscordChannel = {
  id: string;
  guild_id?: string;
};

/** A message as Discord answers its creation. */
export type DiscordMessage = {
  id: string;
  channel_id: string;
};
