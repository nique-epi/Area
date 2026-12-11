import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '@generated/prisma/client.ts';
import { truncateDatabase } from '@test/support/database.ts';

const UNIQUE_VIOLATION = 'P2002';

describe('database schema', () => {
  let prisma: PrismaClient;
  let userId: string;

  beforeAll(() => {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });
    prisma = new PrismaClient({ adapter });
  });

  beforeEach(async () => {
    await truncateDatabase(prisma);
    userId = randomUUID();
    await prisma.user.create({
      data: {
        id: userId,
        name: 'Schema test',
        email: `${userId}@example.test`,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const createWorkflow = () =>
    prisma.workflow.create({
      data: {
        userId,
        name: 'Schema test',
        definition: { trigger: null, reactions: [] },
      },
    });

  it('rejects the same event twice for one workflow', async () => {
    const workflow = await createWorkflow();
    const event = { workflowId: workflow.id, externalEventId: 'event-1' };

    await prisma.processedEvent.create({ data: event });

    await expect(
      prisma.processedEvent.create({ data: event }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_VIOLATION,
    );
  });

  it('accepts the same event id on another workflow and another event on the same one', async () => {
    const first = await createWorkflow();
    const second = await createWorkflow();

    await expect(
      prisma.processedEvent.createMany({
        data: [
          { workflowId: first.id, externalEventId: 'event-1' },
          { workflowId: second.id, externalEventId: 'event-1' },
          { workflowId: first.id, externalEventId: 'event-2' },
        ],
      }),
    ).resolves.toEqual({ count: 3 });
  });

  it('stores the workflow definition as jsonb', async () => {
    const [column] = await prisma.$queryRaw<{ data_type: string }[]>`
      SELECT data_type FROM information_schema.columns
      WHERE table_name = 'workflow' AND column_name = 'definition'`;

    expect(column.data_type).toBe('jsonb');
  });
});
