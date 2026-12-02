# 04 — Fronteiras Arquiteturais

> **Plano do Passo 3 (histórico).** A matriz de fronteiras **vigente**, conferida com o código no Passo 12, está em [docs/context/arquitetura.md §3](../context/arquitetura.md#3-fronteiras-quem-pode-importar-quem). Diferenças conhecidas deste plano: a composição é o arquivo `api/src/composition.ts` (não a pasta `composition/`), o dependency-cruiser usa `tsPreCompilationDeps: 'specify'` (Passo 11) e as regras próprias B1–B3 não aparecem aqui.

> Base: [discovery/04 §8](../discovery/04-architecture-as-is.md), [discovery/06](../discovery/06-dependency-analysis.md). Regras oficiais: G1–G10 ([requirements/03](../requirements/03-mandatory-gates.md)).
> "Enforcement planejado" diferencia **obrigatório** (G1–G10) de **candidato a regra própria** (decisão no Passo 10) e de **convenção documentada** (sem gate). Nenhuma fronteira nova contraria o comportamento exigido.

## 1. Fronteiras

| ID | Fronteira | Componentes | Responsabilidades | Permitido | Proibido | Exceções autorizadas | Regra | Enforcement planejado | Validação |
|---|---|---|---|---|---|---|---|---|---|
| BND-01 | HTTP ↛ dados | `api/src/http/**` × `@prisma/client`, `api/src/repositories/**` | HTTP adapta transporte; dados ficam atrás de serviços | `http → services, domain, config, composition` | Qualquer import (valor, tipo, re-export, dinâmico, `require`, `import('x')` em tipo) de `@prisma/client[/…]` ou `api/src/repositories/**` | Nenhuma | **G4** | dependency-cruiser (obrigatório) | Kit G04-a/b + bateria (tipo, re-export, dinâmico, subpasta, subcaminho) |
| BND-02 | Ambiente só em `config/` | `api/src/**` × `process.env`; `web/src/**` × `import.meta.env` | Configuração tipada e única por aplicação | Ler em `api/src/config/**` e `web/src/config/**` | Qualquer acesso fora (ponto, colchetes, desestruturação, alias de `process`, `globalThis.process`) | As próprias pastas `config/` (definidas pela regra) | **G5** | ESLint com regra AST local `balcao/g5-env-access` (obrigatório) | Kit G05-a/b + bateria |
| BND-03 | Serviços ↛ transporte | `api/src/services/**` (inclui testes) × `express`, `multer`, `api/src/http/**` | Regras de negócio puras | `services → domain, repositories, integrations, config` | Qualquer import, **inclusive só de tipo** e dinâmico | Nenhuma | **G6** | dependency-cruiser com `tsPreCompilationDeps: true` (obrigatório) | Kit G06-a/b + bateria (`import { type X }`, `import()`, `@types` via `import('express')`) |
| BND-04 | SDK de IA isolado | todo `api/` e `web/` fora de `api/src/integrations/**` × `openai[/…]` | Fornecedor atrás de uma integração | `integrations → openai` | Import de `openai` (valor, tipo, subcaminho, dinâmico) em qualquer outro lugar | `api/src/integrations/` (definida pela regra) | **G7** | dependency-cruiser (obrigatório) | Kit G07 + bateria |
| BND-05 | Front ↛ código da API | `web/**` × `api/**` | Front e API se falam só por HTTP | Tipos próprios do front | Qualquer import de arquivo de `api/`, inclusive só de tipo | Nenhuma | **G8** | dependency-cruiser (obrigatório) | Kit G08 + bateria (re-export, valor, `.tsx`) |
| BND-06 | Grafo acíclico | `api/src/**`, `web/src/**` | Direção única de dependências | Grafo DAG | Ciclo de qualquer tamanho, inclusive entre arquivos órfãos e via tipos | Nenhuma | **G9** | dependency-cruiser `circular` sobre todos os arquivos das pastas (obrigatório) | Kit G09-a/b + bateria (3 arquivos, entre pastas, `.tsx`) |
| BND-07 | Composição fora do domínio | `api/src/composition/**` | Ligar implementações | `composition → services, repositories, integrations, config` | `services`, `repositories`, `domain`, `integrations` importarem `composition` | Nenhuma | (G9 cobre o ciclo resultante) | dependency-cruiser regra informativa; **candidato a regra própria** | Teste de configuração |
| BND-08 | Prisma só em repositórios | `api/src/**` fora de `repositories/` × `@prisma/client` | Uma configuração de conexão | `repositories → @prisma/client` | Prisma em `jobs/`, `services/`, `integrations/` | `api/prisma/seed.ts` (fora de `src`) | — (G4 cobre só `http/`) | **Candidato a regra própria** (GAP-H-13, VIO-041) | Passo 10 |
| BND-09 | Domínio é folha | `api/src/domain/**` | Tipos e erros de domínio | nada interno | Importar outras camadas da API | Nenhuma | — | Convenção + candidato | Passo 10 |
| BND-10 | Produção × teste | `api/src/**/*.test.ts` × produção | Testes ao lado do código (padrão fixo) | Testes importam produção | Produção importar arquivo `*.test.ts`; testes fora do padrão serem considerados G3 | Nenhuma | G3 (escopo), G6 (testes em `services/` também contam) | Vitest `include`; depcruise regra informativa | Bateria G3 |
| BND-11 | Harness × Balcão | `harness/**`, configs × `api/`, `web/` | Harness orquestra, não é importado pelo Balcão | Harness lê/roda o Balcão | `api/`/`web/` importarem `harness/`; ferramentas de gate lerem `kit-gates/` ou `harness/violacoes/` | — | RT-10 | Escopo explícito das ferramentas (`api`, `web` como argumentos) | Gates com kit presente (CA-X-08) |
| BND-12 | Cópia × cópia | recursos de uma cópia × de outra | Cada cópia só cria, lê e encerra o que é seu | Recursos com o ID da instância | Endereço fixo; encerrar por porta/nome genérico; volume/projeto/banco comum | Caches globais npm/Docker (intencionais) | RO-01..RO-05 | Gerenciador de ambiente ([07](07-isolation-design.md)); **candidato a regra própria** para endereços fixos no código (GAP-H-12) | Testes de isolamento (Passo 16) |
| BND-13 | Worker ↔ API | `jobs/triage-worker.ts` × `http/` | Processos separados, comunicação pelo banco | `jobs → integrations, repositories, config, composition` | `jobs → http` | Nenhuma | RA-08 | Processo separado verificado na subida; depcruise informativo | CA-V1.5 |

## 2. Matriz de dependências arquiteturais (API)

Leitura: linha = origem, coluna = destino. "Tipo" inclui `import type`.

| Origem | Destino | Permitido | Condição | Regra | Enforcement |
|---|---|---|---|---|---|
| `http` | `services` | Sim | — | — | — |
| `http` | `domain` | Sim | — | — | — |
| `http` | `config` | Sim | — | — | — |
| `http` | `composition` | Sim | Só para obter instâncias de serviços | — | — |
| `http` | `repositories` | **Não** | inclusive tipo | G4 | depcruise |
| `http` | `@prisma/client` | **Não** | inclusive tipo e subcaminhos | G4 | depcruise |
| `http` | `integrations` | Não recomendado | Sugestão passa por serviço | — | Convenção (G7 já barra `openai`) |
| `http` | `openai` | **Não** | — | G7 | depcruise |
| `services` | `domain`, `config` | Sim | — | — | — |
| `services` | `repositories` | Sim | Preferencialmente só interfaces (tipos) recebidas no construtor | — | — |
| `services` | `integrations` | Sim | — | — | — |
| `services` | `http`, `express`, `multer` | **Não** | inclusive tipo e dinâmico | G6 | depcruise |
| `services` | `openai` | **Não** | — | G7 | depcruise |
| `services` | `composition` | **Não** | criaria ciclo | G9 | depcruise |
| `repositories` | `@prisma/client`, `config`, `domain` | Sim | — | — | — |
| `repositories` | `services`, `http` | Não | — | G9 (se ciclo) | Convenção |
| `integrations` | `openai`, `domain`, `config` | Sim | — | — | — |
| `jobs` | `integrations`, `repositories`, `config`, `composition` | Sim | — | — | — |
| `jobs` | `@prisma/client` | Indesejável | Hoje acontece (VIO-041) | — | Candidato BND-08 |
| `jobs` | `http` | Não | — | — | Convenção |
| `domain` | qualquer interno | Não | — | — | Candidato BND-09 |
| qualquer `api/src` | `process.env` fora de `config/` | **Não** | — | G5 | ESLint AST |
| qualquer ⇒ ciclo | — | **Não** | — | G9 | depcruise |

## 3. Matriz (front e entre aplicações)

| Origem | Destino | Permitido | Condição | Regra | Enforcement |
|---|---|---|---|---|---|
| `web/src/pages` | `web/src/api`, `components`, `utils`, `config` | Sim | — | — | — |
| `web/src/api` | `web/src/config` | Sim | Única fonte de `API_URL` | — | — |
| `web/src/**` fora de `config/` | `import.meta.env` | **Não** | — | G5 | ESLint AST |
| `web/**` | `api/**` | **Não** | inclusive tipo, re-export | G8 | depcruise |
| `web/**` | `openai` | **Não** | — | G7 | depcruise |
| `api/**` | `web/**` | Não | Não exigido pelo brief | — | Convenção (sem gate) |
| `blackbox/**` | `api/**` | Não | Contrato via HTTP | — | Fora do escopo dos gates (suíte do repositório base) |

## 4. Observações

- As regras G4/G6/G7/G8 são verificadas sobre **arestas diretas** de import, como a redação do brief ("importa"). Dependências transitivas (ex.: `http → composition → repositories`) são permitidas.
- Imports só de tipo contam em G4, G6, G7, G8 e G9 (REC-10). Para G4/G7/G9 isso é **interpretação mais estrita** (Q-07, Q-08 ainda abertas); ver trade-off T-07 em [16](16-architecture-tradeoffs.md).
- Nenhuma fronteira altera a API HTTP: elas mudam onde o código mora, não o que ele responde.
