import { CELLS, LABELS } from './map-cells.mjs';
import fs from 'fs';
fs.writeFileSync(process.argv[2], JSON.stringify({ cells: CELLS, labels: LABELS }));
