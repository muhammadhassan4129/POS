const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const file = 'prisma/schema.prisma';
const schema = fs.readFileSync(file,'utf8');
const model = `model InvoiceCounter {
  id         Int     @id
  lastNumber Int     @default(0)
  live       Boolean @default(false)
}`;
if (!/provider\s*=\s*"postgresql"/.test(schema)) throw Error('Expected PostgreSQL');
if (/model\s+InvoiceCounter\b/.test(schema) && !schema.includes(model)) throw Error('Existing InvoiceCounter differs. Review before setup.');
if (!schema.includes(model)) fs.appendFileSync(file,'\n\n'+model+'\n');
const prisma = (...args) => execFileSync(process.execPath,[path.resolve('node_modules/prisma/build/index.js'),...args],{stdio:'inherit'});
prisma('validate');
prisma('db','execute','--file',path.resolve('prisma/invoice-counter.sql'),'--schema',file);
prisma('generate');
console.log('Invoice counter ready. Existing sales and counters preserved.');
