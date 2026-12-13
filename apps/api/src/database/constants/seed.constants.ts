export const SEED_DATABASE_HOSTS = ['localhost', '127.0.0.1', 'postgres'];

export const SEED_USER = {
  id: 'seed-user',
  name: 'Seed User',
  email: 'dev@area.local',
  password: 'area-dev-password',
};

export const SEED_ACCOUNT_ID = 'seed-user-credential';

export const SEED_WORKFLOW = {
  id: '00000000-0000-7000-8000-000000000001',
  name: 'Seed workflow',
  definition: { trigger: null, reactions: [] },
  enabled: true,
};

export const CREDENTIAL_PROVIDER_ID = 'credential';
