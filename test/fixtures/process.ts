import { writeFileSync } from 'node:fs';

writeFileSync('argv.json', JSON.stringify(process.argv.slice(process.env.FIXTURE_INCLUDE_SCRIPT ? 1 : 2)));
process.stdout.write(process.env.FIXTURE_STDOUT ?? '');
process.stderr.write(process.env.FIXTURE_STDERR ?? '');
process.exitCode = Number(process.env.FIXTURE_EXIT_CODE ?? 0);
if (process.env.FIXTURE_LARGE_OUTPUT) {
    process.stdout.write('ação'.repeat(100000));
}
if (process.env.FIXTURE_TERMINATE) {
    process.kill(process.pid, 'SIGTERM');
}
