import type {
  NodeDefinition,
  ServiceDefinition,
} from '../../../connectors/registry/index.ts';
import { MILLISECONDS_PER_SECOND } from '../../constants/about.constants.ts';
import type {
  AboutNodeDto,
  AboutResponseDto,
  AboutServiceDto,
} from '../../validators/about.dto.ts';

const summarizeNode = ({ id, description }: NodeDefinition): AboutNodeDto => ({
  name: id,
  description,
});

const summarizeService = ({
  id,
  actions,
  reactions,
}: ServiceDefinition): AboutServiceDto => ({
  name: id,
  actions: actions.map(summarizeNode),
  reactions: reactions.map(summarizeNode),
});

/** Builds the body of /about.json from the client host, the services and the time in milliseconds. */
export function toAboutResponse(
  clientHost: string,
  services: ServiceDefinition[],
  nowInMilliseconds: number,
): AboutResponseDto {
  return {
    client: { host: clientHost },
    server: {
      current_time: Math.floor(nowInMilliseconds / MILLISECONDS_PER_SECOND),
      services: services.map(summarizeService),
    },
  };
}
