import { catalog } from './lib/catalog.js';
if (catalog.items.length !== 20 || new Set(catalog.items.map(x=>x.sku)).size !== 20) throw Error('Catálogo inválido');
console.log('AISHA: 20 SKU únicos verificados para el piloto.');
