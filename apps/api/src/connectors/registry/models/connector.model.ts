/** JSON Schema of one parameter a user fills in for an action or a reaction. */
export type ParameterProperty =
  | { type: 'string'; description: string; enum?: string[] }
  | {
      type: 'integer' | 'number';
      description: string;
      minimum?: number;
      maximum?: number;
    }
  | { type: 'boolean'; description: string };

/** JSON Schema (a draft 2020-12 subset) of the parameters of an action or a reaction. */
export type ParameterSchema = {
  type: 'object';
  properties: Record<string, ParameterProperty>;
  required: string[];
  additionalProperties: false;
};

/** A value an action or a reaction publishes for the later nodes of a workflow. */
export type PublishedKey = {
  key: string;
  type: 'string' | 'number' | 'boolean';
  description: string;
};

/** An action or a reaction of a service, as clients and the engine see it. */
export type NodeDefinition = {
  id: string;
  name: string;
  description: string;
  parameters: ParameterSchema;
  publishes: PublishedKey[];
};

/** What a third-party service offers, as plain data the clients can read. */
export type ServiceDefinition = {
  id: string;
  name: string;
  description: string;
  actions: NodeDefinition[];
  reactions: NodeDefinition[];
};

/** The values a node hands to the later nodes of a run, by key. */
export type PublishedValues = Record<string, string | number | boolean>;

/** One reaction to carry out for the owner of a workflow. */
export type ReactionCall = {
  reaction: string;
  parameters: PublishedValues;
  userId: string;
};

/** One action to look at for the owner of a workflow. */
export type ActionCall = {
  action: string;
  parameters: PublishedValues;
  userId: string;
};

/** Something an action saw on its service, which starts one run. */
export type DetectedEvent = {
  externalId: string;
  published: PublishedValues;
};

/** The server side of a third-party service. */
export interface ServiceConnector {
  readonly definition: ServiceDefinition;

  /** Asks the service what one of its actions saw, for the parameters of a workflow, oldest first. */
  detect?(call: ActionCall): Promise<DetectedEvent[]>;
  react?(call: ReactionCall): Promise<PublishedValues>;
}
