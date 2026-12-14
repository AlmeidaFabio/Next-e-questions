# Deploy e segurança

Este documento reúne as ações operacionais que não podem ser garantidas apenas pelo código versionado. Execute-as no ambiente de produção durante a implantação das correções de segurança e integridade (P0 e P1).

## Variáveis obrigatórias do backend

Confira o `.env` do Laravel em produção:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://api.seu-dominio.com
```

- `APP_URL` deve ser a URL pública da API.
- Não há etapa de envio de código ou verificação de e-mail. O cadastro autentica o usuário imediatamente e não depende de configuração de SMTP.

## Ordem de implantação

1. Faça backup do banco de dados.
2. Publique o backend e rode:

   ```bash
   composer install --no-dev --optimize-autoloader
   php artisan migrate --force
   ```

3. Publique o frontend com o novo build:

   ```bash
   npm ci
   npm run build
   ```

4. Se o deploy não remover automaticamente arquivos apagados do repositório, confirme que `public/error_log`, `error_log` e `public/info.php` não existem no servidor.
5. Revogue os tokens existentes. Esta ação desconecta todos os usuários e é recomendada após a correção da vulnerabilidade crítica de autenticação:

   ```bash
   php artisan auth:revoke-all-tokens --force
   ```

   Os usuários precisarão entrar novamente, mas não precisam confirmar e-mail.

## Rotação de segredos

Avalie rotacionar, como medida preventiva:

- a senha do banco de dados (`DB_PASSWORD`), atualizando também o usuário no MySQL;
- credenciais de SMTP, caso existam;
- `APP_KEY`, se houver suspeita de exposição do ambiente.

A rotação de `APP_KEY` invalida cookies e sessões existentes. Depois de rotacionar, limpe as configurações em cache e reinicie a aplicação. Os tokens do Sanctum ficam armazenados com hash no banco e não dependem de `APP_KEY`.

## Verificação após o deploy

- Cadastro retorna um token e o usuário entra diretamente, sem confirmação de e-mail.
- O login funciona sem etapa de verificação de e-mail.
- Depois do logout, o token usado deixa de autenticar.
- O simulado é selecionado pelo servidor em `POST /api/quizzes/start`, sem expor gabarito.
- Cada resposta é conferida em `POST /api/questions/{id}/check`; a nota oficial é calculada em `POST /api/quizzes` a partir dos IDs das questões e alternativas.
- A exclusão de conta remove usuário, simulados e tokens, sem afetar outras contas.
- `/error_log` não está acessível publicamente.
- `npm audit` e `composer audit` não reportam vulnerabilidades conhecidas.

## Compatibilidade do simulado (P1)

- A listagem pública de questões agora é paginada (`per_page`, no máximo 100) e não retorna `answer`, `explanation` nem `is_correct`.
- Backend e frontend precisam ser implantados juntos: o frontend antigo espera o formato anterior da API.
- Responder às questões agora exige conexão com a API. O fallback offline continua existindo para histórico e sincronização pendente, mas não para validar respostas.

## Testes

No frontend:

```bash
npm run build
```

No backend, quando a extensão `pdo_sqlite` não estiver habilitada no PHP:

```bash
php -d extension=pdo_sqlite -d extension=sqlite3 vendor/bin/phpunit
```

Os testes cobrem cadastro com emissão imediata de token, login sem verificação de e-mail, logout com revogação do token e o comando de revogação em massa.
