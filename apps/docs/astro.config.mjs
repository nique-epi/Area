// @ts-check
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import mermaid from 'astro-mermaid';
import starlightLinksValidator from 'starlight-links-validator';

const REPOSITORY = 'https://github.com/nique-epi/area';
const BASE = '/Area';

export default defineConfig({
  site: 'https://nique-epi.github.io',
  base: BASE,
  integrations: [
    mermaid({
      enableLog: false,
      mermaidConfig: { flowchart: { curve: 'basis' } },
    }),
    starlight({
      title: 'AREA',
      description:
        'Developer documentation of AREA, an automation platform that links an Action of one service to a REAction of another.',
      favicon: '/favicon.svg',
      customCss: ['./src/styles/theme.css'],
      head: [
        {
          tag: 'script',
          attrs: { type: 'module', src: `${BASE}/diagram-motion.js` },
        },
      ],
      social: [{ icon: 'github', label: 'GitHub', href: REPOSITORY }],
      editLink: { baseUrl: `${REPOSITORY}/edit/main/apps/docs/` },
      sidebar: [
        {
          label: 'Understand the project',
          items: ['overview', 'project-layout'],
        },
        { label: 'Subsystems', items: ['server', 'authentication', 'web'] },
        {
          label: 'Reference',
          items: [
            {
              label: 'Authentication API',
              link: `${REPOSITORY}/blob/main/docs/api/auth.md`,
            },
            {
              label: 'Service connectors',
              link: `${REPOSITORY}/blob/main/docs/connectors/README.md`,
            },
            {
              label: 'Engine, worker and hooks',
              link: `${REPOSITORY}/blob/main/docs/architecture/README.md`,
            },
            {
              label: 'Workflow definition',
              link: `${REPOSITORY}/blob/main/docs/workflows/README.md`,
            },
            {
              label: 'Database schema',
              link: `${REPOSITORY}/blob/main/docs/database/README.md`,
            },
            {
              label: 'ADR 0001: job queue',
              link: `${REPOSITORY}/blob/main/docs/adr/0001-file-de-jobs-bullmq-redis.md`,
            },
            {
              label: 'Mobile design',
              link: `${REPOSITORY}/blob/main/docs/design/mobile/README.md`,
            },
          ],
        },
        { label: 'Contribute', items: ['writing-documentation'] },
      ],
      plugins: [starlightLinksValidator()],
    }),
  ],
});
