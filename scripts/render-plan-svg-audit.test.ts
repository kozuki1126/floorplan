import { writeFile } from 'node:fs/promises';
import { test } from 'vitest';
import { createInitialDocument } from '../src/lib/storage';
import { buildPlanSvg } from '../src/lib/planSvg';

test('renders the current A3 audit sheet', async () => {
  const document = createInitialDocument();
  await writeFile('floorplan-a3-audit.svg', buildPlanSvg(document, { drawingScaleMode: 'jis' }), 'utf8');
});
