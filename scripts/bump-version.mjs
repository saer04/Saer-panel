import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const versionTsPath = path.join(root, 'src', 'cep', 'version.ts');
const pkgPath = path.join(root, 'package.json');

const args = process.argv.slice(2);
const action = args[0] || 'patch';
const channelArg = args.find((a) => a.startsWith('--channel='));
const keepHost = args.includes('--keep-host');

function readCurrent() {
  const src = fs.readFileSync(versionTsPath, 'utf8');
  const vMatch = src.match(/SAER_VERSION\s*=\s*'([^']+)'/);
  const hMatch = src.match(/SAER_HOST_VER\s*=\s*(\d+)/);
  const cMatch = src.match(/SAER_CHANNEL(?::\s*\w+)?\s*=\s*'([^']+)'/);
  if (!vMatch || !hMatch || !cMatch) {
    throw new Error('Could not parse src/cep/version.ts');
  }
  return {
    src,
    version: vMatch[1],
    hostVer: Number(hMatch[1]),
    channel: cMatch[1],
  };
}

function parseSemver(v) {
  const m = String(v).trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) throw new Error(`Invalid semver "${v}". Expected X.Y.Z`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

const cur = readCurrent();
let [maj, min, pat] = parseSemver(cur.version);
let nextVersion = cur.version;
let nextHost = cur.hostVer;
let nextChannel = channelArg ? channelArg.split('=')[1] : cur.channel;

if (!['stable', 'beta', 'dev'].includes(nextChannel)) {
  throw new Error(`Invalid channel "${nextChannel}". Use stable, beta, or dev.`);
}

if (action === 'patch') {
  nextVersion = `${maj}.${min}.${pat + 1}`;
  if (!keepHost) nextHost += 1;
} else if (action === 'minor') {
  nextVersion = `${maj}.${min + 1}.0`;
  if (!keepHost) nextHost += 1;
} else if (action === 'major') {
  nextVersion = `${maj + 1}.0.0`;
  if (!keepHost) nextHost += 1;
} else if (action === 'set') {
  const explicit = args[1];
  if (!explicit || explicit.startsWith('--')) {
    throw new Error('Usage: node scripts/bump-version.mjs set X.Y.Z [--channel=stable|beta|dev]');
  }
  const [sm, sn, sp] = parseSemver(explicit);
  nextVersion = `${sm}.${sn}.${sp}`;
  if (!keepHost && nextVersion !== cur.version) nextHost += 1;
} else if (action === 'channel') {
  if (!channelArg) throw new Error('Usage: node scripts/bump-version.mjs channel --channel=beta');
} else {
  throw new Error(`Unknown action "${action}". Use patch, minor, major, set, or channel.`);
}

const updatedTs = cur.src
  .replace(/SAER_VERSION\s*=\s*'[^']+'/, `SAER_VERSION = '${nextVersion}'`)
  .replace(/SAER_HOST_VER\s*=\s*\d+/, `SAER_HOST_VER = ${nextHost}`)
  .replace(/(SAER_CHANNEL(?::\s*\w+)?\s*=\s*)'[^']+'/, `$1'${nextChannel}'`);

fs.writeFileSync(versionTsPath, updatedTs, 'utf8');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

const label = nextChannel === 'stable' ? `v${nextVersion}` : `v${nextVersion}-${nextChannel}`;
console.log(`Updated Saer Panel version: v${cur.version} (#${cur.hostVer}, ${cur.channel}) -> ${label} (#${nextHost}, ${nextChannel})`);
