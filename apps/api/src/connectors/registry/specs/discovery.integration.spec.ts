import { Injectable, Module, type Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Connector } from '@/connectors/registry/decorators/connector.decorator.ts';
import { RegistryModule } from '@/connectors/registry/registry.module.ts';
import {
  ActionNotSupportedError,
  ConnectorDefinitionError,
  ReactionNotSupportedError,
  RegistryService,
  UnknownServiceError,
} from '@/connectors/registry/services/registry.service.ts';
import {
  EchoConnector,
  FakeConnectorsModule,
} from '@/connectors/registry/specs/fake-connectors.module.ts';

@Connector()
class EchoTwinConnector extends EchoConnector {}

@Injectable()
class PlainProvider {
  readonly id = 'plain';
}

@Module({ providers: [EchoTwinConnector] })
class TwinModule {}

@Module({ providers: [PlainProvider] })
class PlainModule {}

async function bootRegistry(...imports: Type[]) {
  const moduleRef = await Test.createTestingModule({
    imports: [RegistryModule, ...imports],
  }).compile();
  await moduleRef.init();
  return moduleRef;
}

describe('RegistryService discovery', () => {
  it.each([
    ['lists every connector of every module, sorted by id', []],
    ['ignores a provider without the connector decorator', [PlainModule]],
  ])('%s', async (_, extraModules: Type[]) => {
    const moduleRef = await bootRegistry(FakeConnectorsModule, ...extraModules);
    expect(
      moduleRef
        .get(RegistryService)
        .definitions()
        .map(({ id }) => id),
    ).toEqual(['clock', 'echo']);
    await moduleRef.close();
  });

  it('lists nothing when no connector is declared', async () => {
    const moduleRef = await bootRegistry();
    expect(moduleRef.get(RegistryService).definitions()).toEqual([]);
    await moduleRef.close();
  });

  it('gives out the connector of a service by its id', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule);
    expect(moduleRef.get(RegistryService).get('echo')).toBe(
      moduleRef.get(EchoConnector),
    );
    await moduleRef.close();
  });

  it('refuses a service no connector serves', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule);
    expect(() => moduleRef.get(RegistryService).get('github')).toThrow(
      UnknownServiceError,
    );
    await moduleRef.close();
  });

  it('refuses a reaction asked of a connector that carries none out', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule);
    expect(() =>
      moduleRef.get(RegistryService).react('clock', {
        reaction: 'send_message',
        parameters: { channel: 'general', text: 'Heard' },
        userId: 'owner',
      }),
    ).toThrow(ReactionNotSupportedError);
    await moduleRef.close();
  });

  it('refuses to ask a connector that detects nothing what its action saw', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule);
    expect(() =>
      moduleRef.get(RegistryService).detect('clock', {
        action: 'minute_elapsed',
        parameters: {},
        userId: 'owner',
      }),
    ).toThrow(ActionNotSupportedError);
    await moduleRef.close();
  });

  it('asks the connector of the service what its action saw', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule);
    const event = { externalId: 'message-1', published: { text: 'hello' } };
    moduleRef.get(EchoConnector).received.set('general', [event]);

    expect(
      await moduleRef.get(RegistryService).detect('echo', {
        action: 'message_received',
        parameters: { channel: 'general' },
        userId: 'owner',
      }),
    ).toEqual([event]);
    await moduleRef.close();
  });

  it('refuses to boot when two connectors share an id', async () => {
    await expect(
      bootRegistry(FakeConnectorsModule, TwinModule),
    ).rejects.toThrow(ConnectorDefinitionError);
  });
});
