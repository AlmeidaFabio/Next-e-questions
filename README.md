# Edital em Questão

Plataforma de estudos para concursos públicos: o usuário monta simulados, recebe correção, acompanha estatísticas e consulta o histórico.

## Stack

- **Frontend:** Next.js 16, React 19, TypeScript, CSS Modules, ESLint.
- **Backend:** Laravel 12, Sanctum, MySQL, PHPUnit.
- **Dados do simulado:** o servidor seleciona as questões e calcula a nota a partir dos IDs das questões e alternativas. O frontend mantém cache local para histórico e sincronização pendente.

## Funcionalidades atuais

- Cadastro e login com token Bearer, sem etapa de verificação de e-mail.
- Seleção de edital, disciplinas e quantidade de questões.
- Montagem e embaralhamento do simulado no servidor, sem expor o gabarito.
- Correção por questão com feedback e explicação.
- Histórico, detalhes do simulado e estatísticas por disciplina.
- Retomada de simulados em andamento no mesmo dispositivo.
- Limpeza dos dados locais e exclusão da conta e dos dados do servidor.
- Política de Privacidade e Termos de Serviço.

Não fazem parte do escopo atual: recuperação de senha, exportação de dados e PWA/service worker.

## Estrutura do projeto

```text
Next-e-questions/
├── src/                     # aplicação Next.js
│   ├── app/                 # páginas do App Router
│   ├── components/          # componentes reutilizáveis
│   ├── contexts/            # autenticação, tema e simulado
│   ├── reducers/            # estado do simulado
│   ├── services/            # API, autenticação e storage local
│   └── types/               # tipos compartilhados
├── public/                  # imagens e favicon
├── server/e-questions-api/  # API Laravel (repositório Git separado)
├── DEPLOYMENT.md            # deploy, segurança e operação
└── eslint.config.mjs        # ESLint flat config
```

### Repositórios

- **Frontend:** `https://github.com/AlmeidaFabio/Next-e-questions`
- **Backend:** `https://github.com/AlmeidaFabio/laravel-equestions-api`

O backend fica em `server/e-questions-api`, mas tem seu próprio `.git` e remote. Ele não faz parte do repositório do frontend; a pasta `/server/` é ignorada no Git do frontend. Alterações no backend devem ser commitadas no repositório Laravel.

## Desenvolvimento local

Requisitos:

- Node.js 20.9 ou superior;
- PHP 8.2 ou superior com extensões usuais do Laravel;
- Composer 2;
- MySQL, ou SQLite para desenvolvimento/testes.

### Backend

```bash
cd server/e-questions-api
composer install
cp .env.example .env
php artisan key:generate
```

Configure o banco no `.env` (o exemplo usa SQLite; para MySQL, ajuste `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` e `DB_PASSWORD`) e depois:

```bash
php artisan migrate --seed
php artisan serve
```

O seed cria os editais e pergunta interativamente quais deles devem receber as questões de exemplo. A API fica em `http://localhost:8000`.

### Frontend

Na raiz do repositório:

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Conteúdo esperado de `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

O frontend fica em `http://localhost:3000`.

## Scripts

Frontend:

```bash
npm run dev        # servidor de desenvolvimento
npm run build      # build de produção
npm run start      # servir o build
npm run lint       # ESLint
npm run lint:fix   # ESLint com correção automática
```

Backend (dentro de `server/e-questions-api`):

```bash
composer test      # testes PHPUnit
composer lint      # verificação de sintaxe dos arquivos PHP
composer audit     # auditoria de dependências PHP
```

## Testes e qualidade

Frontend:

```bash
npm run lint
npm run build
npm audit --omit=dev --audit-level=high
```

Backend:

```bash
php -d extension=pdo_sqlite -d extension=sqlite3 vendor/bin/phpunit
composer lint
composer audit
```

No Linux/macOS, com `pdo_sqlite` já habilitado, basta `php artisan test`. Os testes usam SQLite em memória e cobrem autenticação, exclusão de conta, revogação de token, seleção de questões, correção, nota, estatísticas, paginação e compatibilidade com simulados antigos.

O CI do frontend executa lint, build e auditoria de produção. O CI do backend executa testes, lint e auditoria.

## Arquitetura e API

O backend expõe rotas sob `/api`. As principais são:

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`;
- `DELETE /api/account` — exclui a conta autenticada;
- `GET /api/subjects` — disciplinas disponíveis;
- `POST /api/quizzes/start` — seleciona o simulado no servidor;
- `POST /api/questions/{id}/check` — confere uma alternativa;
- `GET /api/quizzes`, `POST /api/quizzes`, `DELETE /api/quizzes/{clientId}` — histórico;
- `GET /api/stats` — estatísticas do usuário.

As listagens públicas de questões e editais são paginadas e não expõem gabarito nem explicação. O detalhe completo do backend está no [README da API](https://github.com/AlmeidaFabio/laravel-equestions-api#readme).

## Segurança e deploy

Antes de publicar, leia [DEPLOYMENT.md](<DEPLOYMENT.md>). Ele descreve variáveis obrigatórias, ordem de implantação, revogação de tokens e rotação de segredos.

## Suporte

Dúvidas, sugestões ou feedback: suporte@editalemquestao.com

© Edital em Questão
