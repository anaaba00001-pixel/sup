import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'data', 'venues', 'hills.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

function originalCategory(notes = '') {
  return notes.match(/التصنيف الأصلي:\s*([^.]*)/)?.[1]?.trim() ?? '';
}

function classifyPlace(venue) {
  const name = venue.name ?? '';
  const source = originalCategory(venue.notes);
  const text = `${name} ${source}`;

  if (/مربط|فروسية|خيول|إسطبل|مزرعة|منتجع|كافيه|مركز ترفيهي/.test(text)) return 'facility';
  if (/محمية/.test(name)) return 'park';
  if (/وادي|شعيب|شِعب|عين\s|سيل|شلال/.test(name)) return 'wadi';
  if (/كهف|غار/.test(name)) return 'cave';
  if (/نفود|كثبان|صحراء|رمال/.test(name)) return 'desert';
  if (/صخرة|قوس|جرف|فوهة/.test(name) || /تسلق صخور|تكوين صخري/.test(source)) return 'rock_formation';
  if (/جبل|جبال|قمة|حيد جبلي/.test(text)) return 'hill';
  if (/محمية|منتزه|متنزه|حديقة|حير/.test(name) || /محمية|متنزه|حديقة|الحفاظ على الطبيعة/.test(source)) return 'park';
  if (/نقوش|آثار|أثري|تراث|قرية تاريخية|قصر|قلعة/.test(text)) return 'heritage';
  if (/مطلة|إطلالة|مطل/.test(text)) return 'viewpoint';
  return 'facility';
}

for (const venue of data.venues) venue.type = classifyPlace(venue);
fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);

const publicFile = path.join(root, 'public', 'data', 'venues.json');
const publicData = JSON.parse(fs.readFileSync(publicFile, 'utf8'));
const typesBySlug = new Map(data.venues.map((venue) => [venue.slug, venue.type]));
for (const venue of publicData.venues) {
  const type = typesBySlug.get(venue.slug);
  if (type) venue.type = type;
}
fs.writeFileSync(publicFile, `${JSON.stringify(publicData, null, 2)}\n`);

const counts = new Map();
for (const venue of data.venues) counts.set(venue.type, (counts.get(venue.type) ?? 0) + 1);
for (const [type, count] of counts) console.log(`${type}: ${count}`);
