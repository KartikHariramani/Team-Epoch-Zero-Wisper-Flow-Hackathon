import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('====================================================');
console.log('MediFlow Voice — Frontend & PWA Verification Suite');
console.log('Developer: Jayesh Durge | Team: Epoch Zero');
console.log('====================================================\n');

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failed++;
  }
}

// 1. Component existence checks
const components = [
  'VoiceOrb.tsx',
  'TokenCard.tsx',
  'DoctorDashboard.tsx',
  'NotificationBanner.tsx',
  'LanguageSelector.tsx'
];

components.forEach((comp) => {
  const filePath = path.join(__dirname, 'src', 'components', comp);
  assert(fs.existsSync(filePath), `Component exists: src/components/${comp}`);
});

// 2. Hook and service checks
const servicesAndHooks = [
  'hooks/useQueuePolling.ts',
  'hooks/useSpeechRecognition.ts',
  'hooks/useSpeechSynthesis.ts',
  'services/api.ts',
  'services/voiceAssistant.ts',
  'types/index.ts',
  'App.tsx',
  'main.tsx',
  'index.css',
  'vite-env.d.ts'
];

servicesAndHooks.forEach((item) => {
  const filePath = path.join(__dirname, 'src', item);
  assert(fs.existsSync(filePath), `Source file exists: src/${item}`);
});

// 3. PWA Assets checks
const pwaAssets = [
  'public/manifest.json',
  'public/sw.js',
  'public/icons/icon-192.svg',
  'public/icons/icon-512.svg'
];

pwaAssets.forEach((asset) => {
  const filePath = path.join(__dirname, asset);
  assert(fs.existsSync(filePath), `PWA Asset exists: ${asset}`);
});

// 4. Manifest JSON Validation
try {
  const manifestRaw = fs.readFileSync(path.join(__dirname, 'public/manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);
  assert(manifest.name && manifest.short_name, 'manifest.json has valid name and short_name');
  assert(manifest.display === 'standalone', 'manifest.json display is standalone');
  assert(manifest.icons && manifest.icons.length >= 2, 'manifest.json specifies PWA icons');
} catch (e) {
  assert(false, `manifest.json parsing: ${e.message}`);
}

// 5. Service Worker validation
const swContent = fs.readFileSync(path.join(__dirname, 'public/sw.js'), 'utf8');
assert(swContent.includes('addEventListener(\'install\''), 'sw.js handles install event');
assert(swContent.includes('addEventListener(\'fetch\''), 'sw.js handles fetch caching event');

// 6. Production build verification
const distIndex = path.join(__dirname, 'dist', 'index.html');
const distManifest = path.join(__dirname, 'dist', 'manifest.json');
const distSw = path.join(__dirname, 'dist', 'sw.js');
assert(fs.existsSync(distIndex), 'Production build exists: dist/index.html');
assert(fs.existsSync(distManifest), 'Production build copies manifest: dist/manifest.json');
assert(fs.existsSync(distSw), 'Production build copies service worker: dist/sw.js');

console.log('\n====================================================');
console.log('Frontend Verification Summary:');
console.log(`Passed: ${passed} / ${passed + failed} (${((passed / (passed + failed)) * 100).toFixed(1)}%)`);
console.log(`Failed: ${failed}`);
console.log('====================================================');

if (failed > 0) process.exit(1);
