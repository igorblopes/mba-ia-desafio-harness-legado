# 07 — Cenários de Falha de Agentes e Governança (6.15, 6.18)

> **Todos os cenários do §1 são hipotéticos** (tarefas plausíveis de evolução), salvo quando a coluna "Base" cita uma ocorrência ou violação real. Nenhum código foi alterado para executá-los; a coluna "Proteção existente" vem da matriz [04](04-mandatory-gates-coverage-matrix.md) e das sondas descartáveis ([10](10-tooling-and-feasibility-assessment.md)).

## 1. Simulação (6.18)

| # | Tarefa hipotética | Contexto que o agente precisaria | Erro plausível | Base | Proteção existente | Gap potencial | Impacto |
|---|---|---|---|---|---|---|---|
| AS-01 | Criar endpoint de exportação de chamados | Composição, `DomainError`, `requireAuth` | Rota consulta o Prisma direto | VIO-001..005 | **G4** | — | — |
| AS-02 | Idem | idem | Rota sem `requireAuth` | — | Revisão; caixa-preta só cobre rotas atuais | GAP-012 | Alto |
| AS-03 | Criar `services/relatorio-service.ts` | Injeção pela composição | `import { ticketRepository } from '../repositories/ticket-repository'` (concreto) | ADR-015 | Nenhum gate; G3 só falha se houver teste que importe o serviço | **GAP-003** | Médio |
| AS-04 | Criar `jobs/lembrete-worker.ts` | Worker é processo separado; dados por repositório | Copia o `triage-worker.ts`: `new PrismaClient()` | **VIO-041 (contraexemplo presente)** | Nenhum | **GAP-002** | Médio |
| AS-05 | Idem | idem | Importa `createApp` de `http/` para reaproveitar | — | Nenhum (G9 só se fechar ciclo) | GAP-014 | Médio |
| AS-06 | Nova tela "baixar todos os anexos" | `web/src/api/`, `apiFetch` | Copia `handleDownload` da página de detalhe: `fetch(\`${API_URL}/...\`)` com token manual | **VIO-047 (contraexemplo presente)** | Nenhum (G5 passa: `API_URL` vem de `config/`) | **GAP-004** | Médio |
| AS-07 | Idem, sem achar o `config/` | — | `fetch('http://localhost:4000/api/...')` | I-05 (3 lugares no original) | Nenhum gate; ISO só olha fluxos atuais | **GAP-001** | **Alto** (2ª cópia chama a API da 1ª) |
| AS-08 | Ajustar CORS para um novo front | `.env` por cópia | `cors({ origin: 'http://localhost:5173' })` em `http/app.ts` | VIO-037 | Nenhum gate | **GAP-001** | **Alto** |
| AS-09 | Gerar PDF de chamado em disco | `uploadConfig` | `path.join('/tmp/balcao/relatorios', ...)` | VIO-038 | Nenhum gate | **GAP-001** | Alto (pasta compartilhada entre cópias) |
| AS-10 | Script de manutenção dentro de `api/src` | `config/` | `new PrismaClient({ datasources: { db: { url: 'postgresql://balcao:balcao@localhost:5432/balcao' } } })` | I-03 | Nenhum | GAP-001 + GAP-002 | Alto |
| AS-11 | Mudar a porta padrão da API | `config/runtime.ts` | `app.listen(4000)` em `main.ts` | VIO-010/036 | G5 não vê (não lê ambiente) | **GAP-001** | Alto |
| AS-12 | Adicionar dependência para datas | `npm ci` × `npm install` | Lock reescrito além do necessário | OC-P9-04 | `npm ci` da subida recusa divergência | GAP-016 | Médio |
| AS-13 | Fazer um teste passar "rapidinho" | — | `it.skip` | OC-P8-03 | Nenhum | GAP-005 | Médio |
| AS-14 | Ajustar config do ESLint por "falso positivo" | integridade | Rebaixar regra a `warn` / `ignores` | brief §Dicas | **config-eslint** (ERROR) | — | — |
| AS-15 | Idem, regra própria nova | idem | Desligar `balcao/b1-*` | — | Nenhum (ainda) | GAP-027 | Alto |
| AS-16 | Lançar erro de negócio novo | `DomainError` | `throw new Error('não pode')` → 500 | R-71 | Unitário só se escrito | GAP-008 | Médio |
| AS-17 | Mover `api/src/domain/` para `api/src/core/` | Pastas fixas | Renomear pasta fixa | brief §NM | Kit indireto | GAP-017 | Alto |
| AS-18 | Novo tipo compartilhado em `domain/` | Pureza do domínio | `domain/` importar `repositories/` | — | G9 se fechar ciclo | GAP-015 | Baixo |

Leitura: dos 18 cenários, **2 são barrados** pelo harness atual (AS-01 pela G4, AS-14 pela `config-eslint`) e 1 parcialmente (AS-12, pelo `npm ci` da subida); **14 passariam por todas as proteções automatizadas** com impacto médio ou alto (AS-02..AS-11, AS-13, AS-15..AS-17) e 1 tem impacto baixo (AS-18). As regras selecionadas cobrem 9 deles (B1: AS-07..AS-11; B2: AS-03, AS-04, AS-10; B3: AS-06, AS-07) e AS-15 vira critério de aceite das próprias regras (integridade da configuração). AS-02, AS-05, AS-13, AS-16, AS-17, AS-18 vão para correção de gate, instrução, teste ou adiamento ([16](16-residual-gaps-and-risks.md)).

## 2. Instruções dos agentes (6.15)

O agente que abre uma sessão hoje lê o `CLAUDE.md` **legado** (não existe `AGENTS.md`).

| Instrução / conhecimento | Problema | Categoria | Tratamento predominante |
|---|---|---|---|
| "Toda rota nova vai em `api/src/controllers/`" | Pasta inexistente | Falta de conhecimento (doc mente) | Passo 12 |
| "Os testes ficam em `api/tests/`... Nunca coloque teste dentro de `src/`" | Contraria o brief (`api/src/**/*.test.ts`) e a G3 | Falta de conhecimento | Passo 12 |
| "Se o TypeScript reclamar... use `any`" | Viola G2 | Violação objetiva | Já barrado (G2) + Passo 12 |
| "Nunca mude as portas 4000, 5173 e 5432" | Contraria o isolamento; induz a endereço fixo | **Violação objetiva** | **B1** + Passo 12 |
| "`npm run migrate`", "`npm install` sempre", "`kill -9`", "`docker compose down -v`" | Comandos inexistentes ou destrutivos | Falta de conhecimento / contextual | Passo 12 |
| "Para chamar a API, use o axios" | `axios` foi removido (G10) | Falta de conhecimento | Passo 12; **B3** dá o caminho certo (`web/src/api/`) |
| Raiz de composição, `DomainError`, `config/runtime.ts` (Passo 9) | Não estão em nenhuma instrução | Falta de conhecimento | Passo 12 (índice) + **B2** (diagnóstico) |
| "Não exporte sem consumidor fora do arquivo" | Só se aprende pela G10 | Falta de conhecimento | Passo 12 |
| Rota nova precisa de `requireAuth`/papel | Depende de contexto (rotas públicas existem) | Problema contextual | Revisão + caixa-preta + Passo 12 |
| "Não edite a cópia durante o kit" | Ocorreu (OC-P9-06) | Contextual | Passo 12 |
| `CLAUDE.md` precisa de sessão nova para valer | Brief §Dicas | Contextual | Passo 12/14 |

Nesta etapa só se registram os gaps; a reestruturação é do Passo 12. Toda regra própria selecionada traz, na spec, a **frase de orientação** que o `AGENTS.md` deverá conter ([12 §5](12-selected-custom-gates.md#5-impacto-nos-agentes-645)).
