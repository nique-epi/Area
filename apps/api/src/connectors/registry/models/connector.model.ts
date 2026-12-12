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

/** A literal a node receives as a parameter or publishes. */
export type ConnectorValue = string | number | boolean;

/** Something an action saw on its service, which starts one run. */
export type DetectedEvent = {
  externalId: string;
  published: Record<string, ConnectorValue>;
};

/** The server side of a third-party service. */
export interface ServiceConnector {
  readonly definition: ServiceDefinition;

  /** Asks the service what one of its actions saw, for the parameters of a workflow. */
  detect(
    actionId: string,
    parameters: Record<string, ConnectorValue>,
  ): Promise<DetectedEvent[]>;
}
