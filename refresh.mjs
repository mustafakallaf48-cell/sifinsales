// Regenerate totals.json = frozen history (BASELINE) + live sold_products_count.
// Reads live counts from the public product pages — no auth, no exports.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const STORE = 'https://sifin1351.com';

// Frozen pre-import history per SKU (never changes). Edit only if you re-migrate.
const BASELINE = {"6285897012310":21222,"6287038602404":1946,"6287038602718":2730,"6287038602381":371,"6287038602701":5507,"6287034953258":9059,"6287034952480":1325,"674026766150":1746,"6405168322096":862,"6405168322164":793,"6405168321860":561,"6405168322232":436,"6405168321938":235,"6287038603890":1836,"6287038603906":4599,"6287038603913":3643,"6287038603883":1836,"6287038602398":78,"76385596":1122,"875536479":9751,"6288278075065":282,"6287038602411":5770};

// Live catalogue: product slug -> SKU. Add a line here when you add a product.
const PRODUCTS = {"alone-hair-perfume":"6285897012310","orchid-musk":"6287038602404","powder-musk":"6287038602718","alba-musk":"6287038602381","for-you-musk":"6287038602701","gift-package":"6287034953258","pawder-body-mist":"6287034952480","for-you-body-hair-perfume":"674026766150","naxos":"6405168322096","baffin":"6405168322164","rodos":"6405168321860","paros":"6405168322232","hydra":"6405168321938","Khitam-musk-diffusion":"6287038603890","orchid-musk-diffusion":"6287038603906","powder-musk-diffusion":"6287038603913","Oud-musk-diffusion":"6287038603883","ruman-musk":"6287038602398","body-perfume-set":"76385596","sifin-musk-set":"875536479","for-you-perfume":"6288278075065","sifin-summer-package":"6287038602411"};

const num = s => parseInt(String(s).replace(/,/g, ''), 10) || 0;

async function liveCount(slug) {
  try {
    const res = await fetch(`${STORE}/products/${encodeURIComponent(slug)}`, {
      headers: { 'user-agent': 'Mozilla/5.0 (sifin-sold-refresh)' }
    });
    if (!res.ok) return null;
    const html = await res.text();
    // the theme renders the main product's count as "تم بيعه أكثر من N مرة"
    const m = html.match(/تم بيعه أكثر من\s*([\d,]+)\s*مرة/);
    return m ? num(m[1]) : 0;   // no badge => 0 new sales since re-import
  } catch { return null; }
}

// start from the existing file so a transient fetch failure keeps the last-known number
let totals = {};
if (existsSync('totals.json')) { try { totals = JSON.parse(readFileSync('totals.json', 'utf8')); } catch {} }

let ok = 0, failed = [];
for (const [slug, sku] of Object.entries(PRODUCTS)) {
  const live = await liveCount(slug);
  if (live === null) { failed.push(slug); continue; }   // keep previous value
  totals[slug] = (BASELINE[sku] || 0) + live;
  ok++;
}

writeFileSync('totals.json', JSON.stringify(totals));
console.log(`updated ${ok}/${Object.keys(PRODUCTS).length} products`);
if (failed.length) console.error('fetch failed (kept previous):', failed.join(', '));
