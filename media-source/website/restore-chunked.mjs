import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const archive = dirname(fileURLToPath(import.meta.url));
const destination = process.argv[2] ? resolve(process.argv[2]) : join(archive, 'restored');
const files = JSON.parse(readFileSync(join(archive, 'chunks.json'), 'utf8'));
mkdirSync(destination, { recursive: true });

for (const file of files) {
  const parts = file.parts.map(part => readFileSync(join(archive, 'chunks', part)));
  const contents = Buffer.concat(parts);
  const digest = createHash('sha256').update(contents).digest('hex');
  if (contents.length !== file.bytes || digest !== file.sha256) {
    throw new Error('Checksum mismatch: ' + file.name);
  }
  const target = join(destination, file.name);
  writeFileSync(target, contents, { flag: 'wx' });
  console.log(target);
}
