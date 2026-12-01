import { test, expect } from '@playwright/test';

const longName = 'Borda externa da mão — nome sintético muito extenso para verificar a leitura da ficha sem corte e com quebra de linha';
const mockRegion = {
  id: 'sonnal-long', slug: 'sonnal', region_group: 'hands', atlas_area: 'hands',
  name_pt: longName, detail_view: 'both', detail_x: 68, detail_y: 68,
};
const mockTerm = {
  id: 'sonnal-long', slug: 'sonnal', category: 'anatomia', romanization: 'Nome sintético',
  hangul: null, translation_pt: longName, pronunciation_pt: null,
  definition_pt: 'Descrição sintética para verificar a leitura antes das referências no painel selecionado.',
  publication_status: 'published',
};
const references = Array.from({ length: 8 }, (_, index) => ({
  checked_at: '2026-11-06T20:00:00Z',
  source_locator: `Capítulo ${index + 1}, seção sintética para verificar a quebra de linha`,
  content_sources: {
    institution: 'Instituição sintética do teste',
    title: `Documento sintético ${index + 1} com título extenso para reflow`,
    edition: '2', publication_year: null, official_url: `https://example.org/atlas-40/${index + 1}`,
  },
}));

for (const { width, zoom } of [
  { width: 320, zoom: 1 }, { width: 375, zoom: 1 },
  { width: 768, zoom: 1 }, { width: 1280, zoom: 1 },
  { width: 320, zoom: 2 }, { width: 375, zoom: 2 },
]) {
  test(`ficha publicada longa reflui a ${width}px e ${zoom * 100}%`, async ({ page, context, isMobile }, testInfo) => {
    await page.setViewportSize({ width: width * zoom, height: 820 });
    await page.route('**/rest/v1/**', route => {
      const table = new URL(route.request().url()).pathname.split('/').pop();
      const rows = table === 'body_regions' ? [mockRegion] :
        table === 'technical_terms' ? [mockTerm] : table === 'term_sources' ? references : [];
      return route.fulfill({ json: rows });
    });
    await context.route('https://example.org/atlas-40/8', route => route.fulfill({
      contentType: 'text/html; charset=utf-8', body: '<h1>Última referência sintética</h1>',
    }));
    await page.goto('/atlas?region=hands&zoom=1');
    // CSS zoom em um viewport físico ajustado exercita o reflow a 200% sem emular só o pinch zoom.
    if (zoom === 2) await page.addStyleTag({ content: 'html { zoom: 2; }' });

    const drawing = page.getByRole('group', { name: 'Recortes anatômicos interativos' });
    const cutout = drawing.getByRole('button', { name: longName, exact: true });
    await expect(cutout).toBeVisible();
    if (isMobile) await cutout.locator('path').tap();
    else await cutout.press('Enter');
    await expect(cutout).toHaveAttribute('aria-pressed', 'true');

    const inspector = page.getByRole('region', { name: 'Detalhes da região selecionada' });
    const title = inspector.getByText(longName, { exact: true });
    const sourceLinks = inspector.getByRole('link', { name: /Documento sintético/ });
    await expect(sourceLinks).toHaveCount(8);
    await expect(title).toBeVisible();
    await testInfo.attach('inspetor', { body: await inspector.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
    const dims = await title.evaluate(header => {
      const panel = header.closest('.surface-tooltip')!;
      const root = header.ownerDocument.documentElement;
      return {
        titleHeight: header.clientHeight, titleScrollHeight: header.scrollHeight,
        titleWidth: header.clientWidth, titleScrollWidth: header.scrollWidth,
        panelHeight: panel.clientHeight, panelScrollHeight: panel.scrollHeight,
        horizontalOverflow: root.scrollWidth > window.innerWidth + 1,
      };
    });
    expect(dims.titleHeight + 2).toBeGreaterThanOrEqual(dims.titleScrollHeight);
    expect(dims.titleWidth + 2).toBeGreaterThanOrEqual(dims.titleScrollWidth);
    expect(dims.horizontalOverflow).toBe(false);
    expect.soft(dims.panelHeight + 2).toBeGreaterThanOrEqual(dims.panelScrollHeight);
    const mapBox = (await drawing.boundingBox())!;
    const panelBox = (await inspector.boundingBox())!;
    expect(mapBox.x + mapBox.width <= panelBox.x + 1 || mapBox.y + mapBox.height <= panelBox.y + 1).toBe(true);

    await inspector.getByRole('link', { name: 'Abrir ficha técnica' }).focus();
    for (const link of await sourceLinks.all()) {
      await page.keyboard.press('Tab');
      await expect(link).toBeFocused();
    }
    const lastLink = sourceLinks.last();
    await expect(lastLink).toBeInViewport();
    await expect(cutout).toHaveAttribute('aria-pressed', 'true');
    expect.soft(await inspector.locator('.surface-tooltip').evaluate(card => card.scrollTop)).toBe(0);
    const [sourcePage] = await Promise.all([
      context.waitForEvent('page'), isMobile ? lastLink.tap() : page.keyboard.press('Enter'),
    ]);
    await expect(sourcePage.getByRole('heading', { name: 'Última referência sintética' })).toBeVisible();
    await sourcePage.close();
  });
}

test('compara as vistas anterior e posterior do joelho com links persistentes', async ({ page }) => {
  await page.goto('/atlas?region=mureup&zoom=1');
  const regions = page.getByRole('navigation', { name: 'Comparar recortes anatômicos' });
  const posterior = regions.getByRole('link', { name: 'Dobra posterior do joelho' });
  await posterior.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/region=legs-knee-back/);
  await expect(page.locator('[data-legend-zone="legs-knee-back"]')).toHaveAttribute('aria-pressed', 'true');
  await regions.getByRole('link', { name: 'Joelho na vista anterior' }).click();
  await expect(page).toHaveURL(/region=mureup/);
  await expect(page.locator('[data-legend-zone="legs-knee"]')).toHaveAttribute('aria-pressed', 'true');
});
