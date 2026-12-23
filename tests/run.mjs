// Same checks as public/test.html, in the terminal: node tests/run.mjs
import { runTests } from '../public/test.js';
let failed = 0;
const { code } = await runTests((name, ok, why) => { if (!ok) failed++; console.log(ok ? 'OK    ' : 'FAILS ', name, why); });
console.log('Code of this device:', code);
process.exit(failed ? 1 : 0);
