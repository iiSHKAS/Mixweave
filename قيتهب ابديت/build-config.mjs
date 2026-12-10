import fs from 'node:fs';
const version = process.env.VERSION ?? JSON.parse(fs.readFileSync('package.json')).version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid release version');
const config = JSON.parse(fs.readFileSync('src-tauri/tauri.conf.json'));
const pubkey = process.env.TAURI_UPDATER_PUBLIC_KEY || config.plugins.updater.pubkey;
if (!Buffer.from(pubkey, 'base64').toString().startsWith('untrusted comment:')) throw new Error('Invalid updater public key');
if (config.version !== version || JSON.parse(fs.readFileSync('package.json')).version !== version) throw new Error('Source versions must match the release version');
fs.writeFileSync('update-build.json', JSON.stringify({version,bundle:{createUpdaterArtifacts:true},plugins:{updater:{pubkey,requireSignedVersion:true}}},null,2)+'\n');
console.log(`Updater configuration ready for ${version}`);
