// Package only the two portal subdirectories. Never write into a live checkout.
import {mkdir, writeFile} from 'node:fs/promises';
const out = new URL('../dist-portal/jouer/', import.meta.url);
await mkdir(out, {recursive:true});
await writeFile(new URL('index.html',out), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<title>Hirundu · My Apulia Trip</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<script>
(() => {
  let lang='fr';
  try {lang=localStorage.getItem('myapuliatrip:lang')||localStorage.getItem('aracne-language')||lang} catch {}
  lang=new URLSearchParams(location.search).get('lang')||lang;
  if(!['fr','it','en','es'].includes(lang))lang='fr';
  // Never forward an invitation, account code, or any incoming fragment.
  location.replace('../hirundu/?lang='+lang+'#/');
})();
</script></head><body><a href="../hirundu/?lang=fr#/">Hirundu</a></body></html>
`);
