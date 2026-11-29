import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { validateGlossary } from './glossary.mjs';
import { escapeSpreadsheetCell } from './review-export.mjs';

const source = new URL('../content/glossary/review.json', import.meta.url);
const directory = new URL('../review-output/', import.meta.url);
const data = JSON.parse(readFileSync(source, 'utf8'));
const errors = validateGlossary(data, { requireApproval: false });
if (errors.length) throw new Error(errors.join('\n'));

const rows = [[
  'tipo', 'id', 'hangul', 'romanização', 'tradução proposta', 'contexto', 'variantes',
  'instituição', 'documento', 'edição', 'URL', 'localizador', 'observação existente',
  'estado atual', 'parecer técnico', 'parecer linguístico', 'decisão', 'revisor', 'data',
]];
for (const [kind, items] of [['palavra', data.words], ['expressão', data.expressions]]) {
  for (const item of items) {
    for (const reference of item.sources) {
      rows.push([
        kind, item.id, item.hangul, item.romanization, item.meaning_pt ?? item.translation_pt,
        item.context_pt, item.aliases?.join(', ') ?? '', reference.institution, reference.title,
        reference.edition, reference.url, reference.locator, item.review.notes ?? '',
        item.review.status, '', '', '', '', '',
      ]);
    }
  }
}
const csv = '\ufeff' + rows.map(row => row.map(cell => escapeSpreadsheetCell(cell)).join(';')).join('\r\n') + '\r\n';
const [filename, ...extra] = process.argv.slice(2);
if (extra.length || (filename !== undefined && !/^[a-zA-Z0-9][a-zA-Z0-9._-]*\.csv$/.test(filename))) {
  throw new Error('Use um nome de arquivo .csv simples dentro de review-output.');
}
if (filename === undefined) process.stdout.write(csv);
else {
  mkdirSync(directory, { recursive: true });
  writeFileSync(new URL(filename, directory), csv, { flag: 'wx', mode: 0o600 });
  console.log('Planilha de revisão criada em review-output/' + filename);
}
