import { expect, test } from '@playwright/test';

const referenceUrl = 'https://example.org/atlas-fixture/section-2';
const referenceTitle = 'Documento sintético do Atlas';
const referenceLocator = 'Capítulo 2, seção 3';
const reference = {
  source_locator: referenceLocator,
  checked_at: '2026-11-06T20:00:00Z',
  content_sources: {
    institution: 'Instituição sintética',
    title: referenceTitle,
    edition: '2',
    publication_year: null,
    official_url: referenceUrl,
  },
};

for (const { area, checkedZone, missingZone, checkedRegion, missingRegion } of [
  { area: 'arms', checkedZone: 'arms-elbow', missingZone: 'arms-inner-forearm', checkedRegion: 'palgup', missingRegion: 'anpalmok' },
  { area: 'feet', checkedZone: 'apchuk', missingZone: 'dwichuk', checkedRegion: 'apchuk', missingRegion: 'dwichuk' },
]) {
  test(`Atlas do catálogo mostra apenas referências da ficha publicada (${area})`, async ({ page, context, isMobile }, testInfo) => {
    const regions = [checkedRegion, missingRegion].map((slug) => ({
      id: slug, slug, region_group: area, atlas_area: area, name_pt: `Região sintética ${slug}`,
      detail_view: 'both', detail_x: null, detail_y: null,
    }));
    const terms = [checkedRegion, missingRegion].map((region) => ({
      id: `fixture-${region}`, slug: `fixture-${region}`, category: 'anatomia',
      romanization: `Termo sintético ${region}`, hangul: region === missingRegion ? '공개' : null,
      translation_pt: null, pronunciation_pt: null, definition_pt: null, publication_status: 'published',
    }));

    await page.route('**/rest/v1/**', async (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      const regionId = searchParams.get('region_id')?.slice(3);
      let rows: unknown[] = [];
      if (pathname.endsWith('/body_regions')) {
        const slug = searchParams.get('slug');
        rows = slug ? regions.filter(region => slug === `eq.${region.slug}`) : regions;
      }
      if (pathname.endsWith('/body_region_terms') && regionId) {
        const term = terms.find(({ id }) => id === `fixture-${regionId}`)!;
        rows = [
          { term_id: term.id, usage_context: 'surface', anatomical_role: 'surface',
            technical_terms: { slug: term.slug, romanization: term.romanization, translation_pt: null, publication_status: 'published' } },
          { term_id: 'movement-fixture', usage_context: 'movement', anatomical_role: 'movement',
            technical_terms: { slug: 'movement-fixture', romanization: 'Movimento sintético', translation_pt: null, publication_status: 'published' } },
        ];
      }
      if (pathname.endsWith('/technical_terms')) {
        expect(searchParams.get('publication_status')).toBe('eq.published');
        rows = terms.filter(({ slug }) => searchParams.get('slug') === `eq.${slug}`);
      }
      if (pathname.endsWith('/term_sources')) {
        const hasReference = searchParams.get('term_id') === `eq.fixture-${checkedRegion}`;
        rows = hasReference ? [reference] : [
          { ...reference, source_locator: ' ' },
          { ...reference, checked_at: null },
          { ...reference, content_sources: { ...reference.content_sources, official_url: 'javascript:alert(1)' } },
        ];
      }
      await route.fulfill({ json: rows });
    });
    // Verify the opened document without making a network request.
    await context.route(referenceUrl, route => route.fulfill({
      contentType: 'text/html; charset=utf-8', body: '<h1>Referência sintética aberta</h1>',
    }));

    await page.goto(`/atlas?region=${area}&catalogo=1&zoom=1`);
    if (area === 'feet') await page.getByRole('button', { name: 'Planta', exact: true }).click();
    const inspector = page.getByRole('region', { name: 'Detalhes da região selecionada' });
    const selectZone = async (slug: string, region: string) => {
      const zone = page.locator(`[data-legend-zone="${slug}"]`);
      await expect(zone).toHaveAccessibleName(`Região sintética ${region}`);
      if (isMobile) await zone.tap();
      else await zone.press('Enter');
      await expect(zone).toHaveAttribute('aria-pressed', 'true');
    };

    await selectZone(checkedZone, checkedRegion);
    const link = inspector.getByRole('link', { name: referenceTitle, exact: true });
    await expect(link).toHaveAttribute('href', referenceUrl, { timeout: 5000 });
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(inspector).toContainText(referenceLocator);
    await expect(page).toHaveURL(/catalogo=1/);
    await page.reload();
    await expect(link).toBeVisible();
    await testInfo.attach('referencia-conferida', { body: await inspector.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    await expect(inspector.getByRole('link', { name: 'Abrir ficha técnica' }))
      .toHaveAttribute('href', `/tecnica?slug=fixture-${checkedRegion}`);
    const [sourcePage] = await Promise.all([context.waitForEvent('page'), isMobile ? link.tap() : link.click()]);
    await expect(sourcePage.getByRole('heading', { name: 'Referência sintética aberta' })).toBeVisible();
    expect(sourcePage.url()).toBe(referenceUrl);
    await sourcePage.close();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await selectZone(missingZone, missingRegion);
    await expect(inspector).toContainText(`Termo sintético ${missingRegion}`);
    await expect(inspector).toContainText('a referência técnica precisa ser verificada', { ignoreCase: true });
    await expect(link).toHaveCount(0);
    await expect(inspector.getByText(referenceLocator, { exact: false })).toHaveCount(0);
    await testInfo.attach('referencia-indisponivel', { body: await inspector.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
  });
}
