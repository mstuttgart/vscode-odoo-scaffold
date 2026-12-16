import { writeFileSync } from 'node:fs';

writeFileSync('argv.json', JSON.stringify(process.argv.slice(2)));
process.stdout.write(process.env.FIXTURE_STDOUT ?? '');
process.stderr.write(process.env.FIXTURE_STDERR ?? '');
process.exitCode = Number(process.env.FIXTURE_EXIT_CODE ?? 0);
