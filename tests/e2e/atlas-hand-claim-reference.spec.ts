import { expect, test } from '@playwright/test';

const sourceUrl = 'https://research.kukkiwon.or.kr/homepage/boardMedia/11621';

test('a grafia de Sonnal tem sua referência ao lado e mantém a lista da ficha', async ({ page, context, isMobile }) => {
  await page.setViewportSize({ width: isMobile ? 320 : 1280, height: 820 });
  await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }));
  await context.route(sourceUrl, route => route.fulfill({
    contentType: 'text/html; charset=utf-8', body: '<h1>Destino sintético da referência</h1>',
  }));
  await page.goto('/atlas?region=hands&zoom=1');
  const zone = page.locator('[data-legend-zone="sonnal"]');
  await expect(zone).toBeVisible();
  if (isMobile) await zone.tap();
  else await zone.press('Enter');
  await expect(zone).toHaveAttribute('aria-pressed', 'true');

  const inspector = page.getByRole('region', { name: 'Detalhes da região selecionada' });
  await expect(inspector.locator('[lang="ko"]')).toHaveText('손날');
  const fieldSource = inspector.getByText('Fonte do Hangul:', { exact: false }).getByRole('link');
  await expect(fieldSource).toHaveAttribute('href', sourceUrl, { timeout: 5000 });
  await expect(fieldSource).toContainText('Sonnal; PDF pp. 74-75');
  await expect(fieldSource).toHaveAttribute('rel', 'noopener noreferrer');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  const summary = inspector.getByText('Fontes e referências', { exact: true });
  await summary.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(fieldSource).toBeFocused();
  const [destination] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
  await expect(destination.getByRole('heading', { name: 'Destino sintético da referência' })).toBeVisible();
  expect(destination.url()).toBe(sourceUrl);
  await destination.close();

  await summary.focus();
  await page.keyboard.press('Enter');
  const generalSources = inspector.locator('.hand-term-sources');
  await expect(generalSources).toHaveAttribute('open', '');
  await expect(generalSources.getByRole('link')).toHaveCount(2);
  await expect(zone).toHaveAttribute('aria-pressed', 'true');
});
