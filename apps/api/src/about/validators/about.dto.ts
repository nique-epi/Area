/** An action or a reaction as /about.json lists it. */
export class AboutNodeDto {
  name: string;
  description: string;
}

/** A service with its actions and reactions. */
export class AboutServiceDto {
  name: string;
  actions: AboutNodeDto[];
  reactions: AboutNodeDto[];
}

/** The client that made the request. */
export class AboutClientDto {
  host: string;
}

/** The server time, in Unix seconds, and the services it offers. */
export class AboutServerDto {
  current_time: number;
  services: AboutServiceDto[];
}

/** Body of GET /about.json. */
export class AboutResponseDto {
  client: AboutClientDto;
  server: AboutServerDto;
}
