# Автодеплой на GitHub Pages (GitHub Actions)

Файл `deploy-pages.yml` в этой папке — готовый workflow: собирает `app/dist` с секретами
Supabase и публикует на GitHub Pages.

GitHub не разрешает пушить файлы в `.github/workflows/**` обычным Personal Access Token
(нужен scope `workflow`), поэтому файл лежит здесь. Чтобы включить автодеплой:

**Вариант 1 — через интерфейс GitHub (без токена):**
1. Откройте <https://github.com/Amin0997/SIM/new/main?filename=.github/workflows/deploy-pages.yml>
2. Скопируйте туда содержимое `deploy-pages.yml` и нажмите Commit.
3. Settings → Pages → Build and deployment → Source = **GitHub Actions**.
4. Actions → «Deploy to GitHub Pages» → Run workflow (или просто пуш в main).

**Вариант 2 — токен со scope `workflow`:**
```bash
git mv .github/workflows.disabled/deploy-pages.yml .github/workflows/deploy-pages.yml
git commit -m "ci: включить автодеплой на GitHub Pages"
git push
```

Секреты уже добавлены в репозиторий: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
`VITE_ADMIN_EMAIL` (Settings → Secrets and variables → Actions).

До включения CI публикация выполняется вручную: сборка `app/dist` пушится в ветку
`gh-pages`, откуда её раздаёт Pages (Source = Deploy from a branch, `gh-pages` / root).
