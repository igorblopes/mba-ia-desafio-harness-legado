# 03 — Validação operacional e funcional

## 1. Primeira inicialização (Clone A)

- **Quem executou:** sessão nova de agente, só com o repositório (doc 06). Comando: `npm run up` na raiz. Código 0.
- **Etapas observadas:** pré-requisitos; identidade `balcao-ebc894a5`; portas alocadas; `npm ci` ×3 com lockfiles preservados; hook ativado (`core.hooksPath=.githooks`) com o **aviso** `.githooks/pre-commit sem permissão de execução`; Postgres 16 saudável; 4 migrations; banco de testes criado e migrado; seed com 6 registros; API, worker e front iniciados; CORS conferido; `Status: READY (30.4 s)`.
- **Recursos criados:** projeto/container/rede/volume `balcao-balcao-ebc894a5*`, `.balcao/` (estado, logs, uploads), `api/.env`.
- **Informação adicional exigida durante a execução:** nenhuma.

Saída real sanitizada (trecho, HOM-START-A-003; a primeira subida tem o mesmo formato):

```text
Instância ... balcao-ebc894a5
Cópia ....... /home/user/homologacao/workspace-a/balcao
[OK] Pré-requisitos  [OK] Dependências  [OK] Banco de dados  [OK] Migrations  [OK] Seed
[OK] API (iniciado)  [OK] Worker (iniciado)  [OK] Front (iniciado)  [OK] Front→API (CORS)
  Front ...... http://localhost:28926
  API ........ http://localhost:28763        (health: http://localhost:28763/api/health)
  Banco ...... balcao_balcao_ebc894a5 em 127.0.0.1:31097   (testes: balcao_balcao_ebc894a5_test)
  Anexos ..... /home/user/homologacao/workspace-a/balcao/.balcao/uploads
  Worker ..... PID 1383 (triagem a cada 2000 ms, só no banco balcao_balcao_ebc894a5)
  IA ......... fake (sem chave)
Status: READY (20.4 s)
```

## 2. Saída da inicialização × exigido

| Informação | Esperada (enunciado/README) | Observada | Correta? |
|---|---|---|---|
| Endereço do front | Sim | `http://localhost:28926` (A), `:31394` (B) | Sim |
| Endereço da API | Sim | `:28763` (A), `:24270` (B), com URL de health | Sim |
| Banco | Sim | nome, porta, URL e banco de testes por cópia | Sim |
| Pasta de anexos | Sim | `<cópia>/.balcao/uploads` | Sim |
| Identidade, worker, Docker, PIDs, contas, comandos | README §2.4 | presentes | Sim |

## 3. Readiness

| Componente | Evidência de "pronto" (não só processo) | Status |
|---|---|---|
| Postgres | healthcheck do Compose `healthy`; migrations aplicadas | Pronto |
| API | `/api/health` 200 em A, B, E; logins 200 | Pronto |
| Worker | chamados triados em ~3 s em A e B (telas e API) | Pronto |
| Front | telas carregam, login, CORS conferido pela subida | Pronto |
| `npm run status` | `READY` código 0; depois do reinício do host, `DEGRADED` código 1 com "PID registrado não existe" (correto) | Fiel ao estado real |

## 4. Seed

| Conta de desenvolvimento | Perfil | Autenticação | Resultado funcional |
|---|---|---|---|
| `admin@balcao.dev` | `admin` | API 200 (A, E pela sessão independente); tela A e B | Vê estatísticas, não vê "Novo chamado" |
| `agente@balcao.dev` | `agent` | API 200; tela A e B | Lista "Chamados", assume, sugere, resolve (REG-E2E-002) |
| `cliente@balcao.dev` | `customer` | API 200; tela A e B | "Meus chamados", abre chamado, anexa |

As contas vieram da subida de cada clone novo (banco vazio antes). A seed repetida criou 0 registros.

## 5. Fluxos funcionais

| Fluxo | Resultado esperado | Resultado observado | Status |
|---|---|---|---|
| Login das 3 contas pela tela, A e B | Entram com o papel certo | 6/6 (r2). A r1 teve 1 FAIL **do script de homologação** (lia o título antes de ele renderizar; captura mostra a tela correta) | PASS |
| Fluxo 3 em A pela tela | "Em triagem" → "Financeiro / prioridade Urgente" ≤ 15 s | 3,3 s, sem recarregar | PASS |
| Anexo `.txt` em A | Aparece na pasta de A e não na de B | A 0→1; B 0→0 | PASS |
| Lista de B (consulta bem-sucedida) | Não mostra o chamado de A | 3 linhas, nenhum de A; o id de A em B não abre | PASS |
| Chamado em B | Triado | 3,3 s | PASS |
| Lista de A | Não mostra o de B | PASS | PASS |
| Caixa-preta do base `e515681` contra A e B | 51/51 ×2, sem chave de IA | 51/51 e 51/51 | PASS |
| Regressão funcional HTTP (22 cenários) | 21 PASS + 1 XFAIL (PRE-REG-001) | 1ª execução: 20 PASS, **1 FAIL** (REG-FUNC-008), 1 XFAIL; reexecuções: 21+1 | FAIL → corrigido (INC-016, doc 04 §6) |
| Navegador (REG-FRONT/E2E, 5 fluxos) | 5/5 | NOT RUN no ambiente do avaliador (Playwright não encontrado, DEF-HOM-02); com o pacote visível pelo `HOME`: 5/5 | PASS após correção documental |
| Unitários (52), integração (7), `tsc` api/web, build do front | Verdes | Verdes | PASS |

## 6. Persistência e workers

- Cada clone usou só o seu banco (`balcao_balcao_ebc894a5`, `balcao_balcao_cf22ae79`, `balcao_copia_a_cf0004f7`) no seu container; o worker imprime e usa só o banco da própria cópia.
- Escrita, leitura e atualização: chamado criado, triado, anexado, respondido e resolvido (REG-E2E-001/002).
- Job assíncrono: chamado criado → worker da mesma cópia classifica (`billing/urgent`) → estado persistido → tela mostra. Feito em A e B, e de novo com a outra cópia parada (doc 05).
- **Recuperação real:** o container de homologação foi reciclado entre 03/12 e 08/12 (processos mortos, Postgres `Exited 255`). `npm run status` disse `DEGRADED` (código 1, "PID registrado não existe"); `npm run up` descartou os registros antigos, reaproveitou o volume e as portas, aplicou 0 migrations, criou 0 registros de seed e ficou READY em 20,4 s, sem nenhum passo manual (HOM-START-A-002/003).
- Reinicialização com dados: `down` + `up` em A preservou os 128 chamados do cliente e os 30 anexos; em B, os dados de B (HOM-STOP-001/002).
