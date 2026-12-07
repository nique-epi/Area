import { Injectable, Module, type Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Connector } from '../decorators/connector.decorator.js';
import { RegistryModule } from '../registry.module.js';
import {
  ConnectorDefinitionError,
  RegistryService,
} from '../services/registry.service.js';
import { EchoConnector, FakeConnectorsModule } from './connector.fixture.js';

@Connector()
@Injectable()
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
  it('lists every connector of every module, sorted by id', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule);
    expect(
      moduleRef
        .get(RegistryService)
        .list()
        .map(({ id }) => id),
    ).toEqual(['clock', 'echo']);
    await moduleRef.close();
  });

  it('lists nothing when no connector is declared', async () => {
    const moduleRef = await bootRegistry();
    expect(moduleRef.get(RegistryService).list()).toEqual([]);
    await moduleRef.close();
  });

  it('ignores a provider without the connector decorator', async () => {
    const moduleRef = await bootRegistry(FakeConnectorsModule, PlainModule);
    expect(
      moduleRef
        .get(RegistryService)
        .list()
        .map(({ id }) => id),
    ).toEqual(['clock', 'echo']);
    await moduleRef.close();
  });

  it('refuses to boot when two connectors share an id', async () => {
    await expect(
      bootRegistry(FakeConnectorsModule, TwinModule),
    ).rejects.toThrow(ConnectorDefinitionError);
  });
});
