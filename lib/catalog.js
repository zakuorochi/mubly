import fs from 'node:fs';
export const catalog = JSON.parse(fs.readFileSync(new URL('../data/catalog.json',import.meta.url),'utf8'));
export const products = new Map(catalog.items.map(x=>[x.sku,x]));
if (products.size!==20 || catalog.items.some(x=>x.vendedor!=='FALABELLA_PERU')) throw Error('Catálogo de prueba inválido');
