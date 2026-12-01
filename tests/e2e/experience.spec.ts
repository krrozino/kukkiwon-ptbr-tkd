import { expect, test } from '@playwright/test';

test('um aluno encontra Sonnal, consulta fontes e chega ao Atlas', async ({ page }) => {
  await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }));
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'O que você quer estudar?' }).fill('손날');
  await page.getByRole('button', { name: 'Buscar na biblioteca' }).click();
  const item = page.getByRole('link', { name: 'Sonnal', exact: true });
  await expect(item).toBeVisible();
  await item.click();
  await expect(page.getByRole('heading', { name: 'Sonnal', exact: true })).toBeVisible();
  await expect(page.locator('main [lang="ko"]').first()).toContainText('손날');
  await expect(page.locator('main a[href^="https://research.kukkiwon.or.kr/"]').first()).toBeVisible();
  await page.getByRole('link', { name: 'Ver no Atlas' }).click();
  await expect(page).toHaveURL(/region=sonnal/);
  await expect(page.locator('.hand-current-region')).toContainText('Sonnal');
  await expect(page.getByRole('link', { name: 'Abrir ficha na biblioteca' }).first()).toBeVisible();
});

test('busca tem filtros, vazio útil e histórico reproduzível', async ({ page }) => {
  await page.goto('/biblioteca?q=palma');
  await expect(page.locator('.library-results a')).not.toHaveCount(0);
  await page.getByLabel('Área de estudo', { exact: true }).selectOption('balkisul');
  await expect(page.getByText('Nenhuma ficha encontrada')).toBeVisible();
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  expect(await page.locator('.library-results a').count()).toBeGreaterThanOrEqual(40);
  await page.getByLabel('Área de estudo', { exact: true }).selectOption('sonkisul');
  await expect(page.locator('.library-results a')).toHaveCount(26);
  await page.getByLabel('Área de estudo', { exact: true }).selectOption('poomsae');
  await expect(page.locator('.library-results a')).toHaveCount(17);
  await expect(page.getByRole('region', { name: 'Forma Taegeuk' }).getByRole('link')).toHaveCount(8);
  await page.getByRole('button', { name: 'Limpar filtros' }).click();
  await page.getByRole('searchbox', { name: 'Buscar na biblioteca', exact: true }).fill('손날');
  const outsideStrike = page.getByRole('link', { name: 'Sonnal-bakkat-chigi', exact: true });
  await expect(outsideStrike).toBeVisible();
  const matchingCount = await page.locator('.library-results a').count();
  await page.reload();
  await expect(page.locator('.library-results a')).toHaveCount(matchingCount);
  await page.getByLabel('Área de estudo', { exact: true }).selectOption('sonkisul');
  await expect(outsideStrike).toBeVisible();
  await expect(page.locator('.library-results a')).toHaveCount(3);
});

test('Iron filtra níveis teóricos e valida revisão rápida com fonte', async ({ page }) => {
  await page.goto('/biblioteca/iron');
  await expect(page.locator('.library-results a')).toHaveCount(61);
  await page.getByRole('button', { name: 'Básico (Iniciante)' }).click();
  await expect(page.locator('.library-results a')).toHaveCount(20);
  const quiz = page.getByRole('region', { name: 'Revisão rápida de compreensão teórica' });
  await quiz.getByLabel('Assunto das questões').selectOption('História e instituições');
  await quiz.getByRole('button', { name: /Comitê Olímpico Internacional diretamente/ }).click();
  await expect(quiz.getByText('Releia com atenção:')).toBeVisible();
  await quiz.getByRole('button', { name: 'Revisar erros' }).click();
  await expect(quiz.locator('.iron-quiz-card')).toHaveCount(1);
  await quiz.getByRole('button', { name: 'Kukkiwon', exact: true }).click();
  await expect(quiz.getByText('Correto:')).toBeVisible();
  await expect(quiz.getByRole('link', { name: /Abrir ficha de referência/ })).toHaveAttribute(
    'href', '/biblioteca/iron/iron-instituicoes-kukkiwon-wt-cbtkd',
  );
  await expect(quiz.getByRole('link', { name: /^Kukkiwon ·/ })).toHaveAttribute('href', /^https:/);
  await page.reload();
  await expect(quiz.getByRole('button', { name: 'Kukkiwon', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await quiz.getByRole('button', { name: 'Reiniciar este nível' }).click();
  await expect(quiz.getByRole('button', { name: 'Kukkiwon', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(quiz.getByRole('button', { name: 'Revisar erros' })).toBeDisabled();
});

test('reiniciar um assunto preserva respostas de outros assuntos após recarga', async ({ page }) => {
  await page.goto('/biblioteca/iron');
  const quiz = page.getByRole('region', { name: 'Revisão rápida de compreensão teórica' });
  const card = quiz.locator('.iron-quiz-card').first();
  const firstTopic = (await card.locator('.eyebrow').textContent())!.split(' · ').at(-1)!;
  await card.getByRole('button').first().click();
  const filter = quiz.getByLabel('Assunto das questões');
  const secondTopic = (await filter.locator('option').allTextContents()).slice(1).find(name => name !== firstTopic)!;
  await filter.selectOption(secondTopic);
  await card.getByRole('button').first().click();
  await quiz.getByRole('button', { name: 'Reiniciar este assunto' }).click();
  await expect(card.getByRole('button').first()).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await filter.selectOption(firstTopic);
  await expect(card.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true');
});

test('professor vincula a biblioteca ao currículo local e o aluno reabre a ficha', async ({ page }) => {
  await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }));
  await page.goto('/curriculos');
  await page.getByRole('button', { name: 'Montar currículo neste navegador', exact: true }).click();
  await page.getByRole('button', { name: 'Adicionar conteúdo', exact: true }).click();
  await page.getByRole('button', { name: 'Vincular técnica do catálogo', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Buscar técnica para inserir', exact: true }).fill('sonnal');
  await page.getByRole('button', { name: 'Sonnal · Borda externa da mão (mão em faca)', exact: true }).click();
  await page.getByRole('button', { name: 'Salvar currículo neste navegador', exact: true }).click();
  await page.reload();
  await page.getByRole('link', { name: 'Consultar Sonnal na biblioteca', exact: true }).click();
  await expect(page).toHaveURL(/\/biblioteca\/sonkisul\/sonnal/);
});

test('favorito da biblioteca continua acessível no caderno de estudos', async ({ page }) => {
  await page.goto('/biblioteca/sonkisul/sonnal');
  await page.getByRole('button', { name: /Salvar nos estudos/ }).click();
  await page.goto('/estudos');
  await page.locator('.study-items').getByRole('button', { name: 'Sonnal', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Ficha contextual' })).toContainText('손날');
  await expect(page.getByRole('link', { name: 'Abrir ficha completa' })).toHaveAttribute('href', '/biblioteca/sonkisul/sonnal');
});

test('configuração sem fonte individual não recebe Hangul ou referência inventada', async ({ page }) => {
  await page.goto('/biblioteca/sonkisul/seun-pyeonjumeok');
  await expect(page.locator('main [lang="ko"]')).toHaveCount(0);
  await expect(page.getByText('A coleção atual não traz uma referência individual para esta configuração.')).toBeVisible();
  await expect(page.locator('.ficha-sources a')).toHaveCount(0);
});

test('menu móvel funciona com teclado e atalho pula para o conteúdo', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Pular para o conteúdo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#primary-links').getByRole('link', { name: 'Biblioteca' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator('#primary-links').getByRole('link', { name: 'Biblioteca' }).click();
  await expect(page).toHaveURL(/\/biblioteca/);
});

for (const width of [375, 768, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    test(`fluxo cabe em ${width}px no tema ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: theme });
      await page.route('**/rest/v1/**', route => route.fulfill({ json: [] }));
      for (const route of ['/', '/biblioteca', '/biblioteca/sonkisul/sonnal', '/atlas?region=sonnal&zoom=1', '/curriculos', '/estudos', '/escolas']) {
        await page.goto(route);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(width);
      }
    });
  }
}
