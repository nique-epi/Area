/** A channel as Discord describes it; a channel outside any server has no `guild_id`. */
export type DiscordChannel = {
  id: string;
  guild_id?: string;
};

/** A message as Discord lists it or answers its creation; `content` is empty without the Message Content intent. */
export type DiscordMessage = {
  id: string;
  channel_id: string;
  type: number;
  content: string;
  author: { id: string; username: string; bot?: boolean };
};
