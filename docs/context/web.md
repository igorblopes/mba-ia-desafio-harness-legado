# Contexto do front (`web/`)

> Nível 2. Para página, componente, chamada à API, sessão e configuração do front. Mapa geral: [arquitetura.md](arquitetura.md). Exemplos: [padroes.md](padroes.md).

## 1. Organização

| Caminho | Papel |
|---|---|
| `web/src/main.tsx` | Rotas (`react-router-dom`) e layout; entrada fixa do brief |
| `web/src/pages/` | Telas: `LoginPage`, `RegisterPage`, `TicketsPage`, `NewTicketPage`, `TicketDetailPage`, `StatsPage` |
| `web/src/components/` | `Layout`, `StatusBadge` |
| `web/src/api/` | **Única camada de rede e sessão** (B3): `client.ts` (`apiFetch`, `getToken`, limpeza da sessão em 401), `auth.ts` (login, cadastro, logout, usuário em `localStorage`), `tickets.ts`, `stats.ts` e os tipos que o front usa |
| `web/src/config/env.ts` | **Única leitura de `import.meta.env`** (G5): `API_URL`, vindo de `VITE_API_URL` (o `npm run up` passa o endereço da API da cópia ao iniciar o Vite), com o padrão antigo |
| `web/src/utils/` | `format.ts` (rótulos e datas), `errors.ts` (`errorMessage`) |
| `web/src/styles.css` | Estilo único; não há biblioteca de componentes (convenção herdada, não é gate) |
| `web/vite.config.ts` | Porta do Vite; a subida passa a porta da cópia pela linha de comando |

Não existe `web/src/store/` nem axios (o `CLAUDE.md` antigo citava os dois; ver [context-engineering/01](../context-engineering/01-documentation-assessment.md)). <!-- check-docs: ignorar -->

## 2. Regras

| Regra | Como cumprir | Gate |
|---|---|---|
| Nenhum arquivo de `web/` importa de `api/`, nem tipo | Declare o tipo do lado do front, em `web/src/api/<recurso>.ts` | G8 |
| `import.meta.env` só em `web/src/config/` | Acrescente a variável em `config/env.ts` e importe de lá | G5 |
| Rede, sessão e `API_URL` só em `web/src/api/` | Página chama `getTicket(id)`, `login(...)`, `downloadAttachment(id)`; nunca `fetch` ou `localStorage` | B3 |
| Endereço ou porta fixos só em `web/src/config/` | Use `API_URL`; caminho relativo (`/tickets`) é livre | B1 |
| Sem `any` explícito, sem variável/import sem uso | Tipar com os tipos de `web/src/api/`; `catch (err)` com `errorMessage(err)` | G2 |
| Sem export ou arquivo sem uso | Não exporte o que só o próprio arquivo usa | G10 |
| Sem ciclo de import | `api/` não importa `pages/` nem `components/` | G9 |

## 3. Receitas

**Chamada nova à API:** função em `web/src/api/<recurso>.ts` com `apiFetch<Tipo>('/caminho', opções)`; a página importa a função. `apiFetch` lê o corpo como JSON, põe o token e limpa a sessão em 401. Quando isso mudaria o comportamento (upload com `FormData`, download de arquivo), a função fica em `web/src/api/` usando `fetch` direto, como `uploadAttachment` e `downloadAttachment` em `tickets.ts`.

**Página nova:** componente em `web/src/pages/`, rota em `web/src/main.tsx`, dados pelas funções de `web/src/api/`, estado local com `useState`/`useEffect` (como `StatsPage.tsx`).

**Endereço da API:** cada cópia tem o seu, definido por `npm run up`. Abra o front pelo endereço `http://localhost:<porta>` que a subida imprime (CORS aceita `localhost`, não `127.0.0.1`).

## 4. Validação

O front não tem testes automatizados próprios. A validação é `npm run gates` (G1 `tsc` de `web/`, G2, G5, G8, G9, G10, B1, B3) e, para mudança visível, abrir o front da cópia e usar as contas da seed. A qualidade visual está fora do escopo do brief.
