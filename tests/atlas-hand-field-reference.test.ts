import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PublicHandTerm } from '../src/components/atlas/PublicHandContent';
import { getHandTerm, type HandTerm } from '../src/lib/public-hand';

const row = (field: string, url: string, locator: string) => ({
  field,
  reference: { institution: 'Instituição sintética', title: 'Documento sintético', edition: '1', url, locator },
});
const romanization = row('romanization', 'https://example.org/romanizacao', 'Localizador da romanização');
const hangul = row('hangul', 'https://example.org/hangul', 'Localizador do Hangul');

function render(evidence: HandTerm['evidence']) {
  const term = getHandTerm('sonnal');
  if (!term?.hangul) throw new Error('A ficha estática de Sonnal precisa ter Hangul');
  return renderToStaticMarkup(createElement(PublicHandTerm, { term: { ...term, evidence }, compact: true }));
}

it('atribui ao Hangul apenas a referência explícita do próprio campo', () => {
  const html = render([romanization, hangul]);
  const field = html.match(/<small>Fonte do Hangul:[\s\S]*?<\/small>/)?.[0];
  expect(field).toContain('href="https://example.org/hangul"');
  expect(field).toContain('Localizador do Hangul');
  expect(field).not.toContain('Localizador da romanização');
  expect(html).toContain('href="https://example.org/romanizacao"');
  expect(html).toContain('Fontes e referências');
});

it.each([
  ['vínculo ausente', []],
  ['localizador vazio', [row('hangul', 'https://example.org/hangul', ' ')]],
  ['URL insegura', [row('hangul', 'javascript:alert(1)', 'Página sintética')]],
] satisfies Array<[string, HandTerm['evidence']]>)('sem fallback para outro campo com %s', (_, invalid) => {
  const html = render([romanization, ...invalid]);
  expect(html).not.toContain('Fonte do Hangul:');
  expect(html).toContain('href="https://example.org/romanizacao"');
});
