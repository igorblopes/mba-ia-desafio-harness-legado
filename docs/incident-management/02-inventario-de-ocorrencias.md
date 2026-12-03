# 02 — Inventário das ocorrências anteriores (6.3, 6.24)

> Passo 13 · 2026-12-02 · base `7e65e4c`. Fonte: as ocorrências `OC-P<passo>-NN` anotadas durante os Passos 5–12 nos documentos de cada passo (lista de fontes em [01 §2](01-requisitos-e-fontes.md#2-fontes-disponíveis)). Nada aqui foi criado para este passo: só se classifica o que já estava registrado. Os exemplos ilustrativos dos prompts dos passos **não** entram.

## 1. Classificação usada

| Classe | Significado ([processo §1](../incidentes/processo.md#1-o-que-é-incidente)) |
|---|---|
| **INC** | Atende aos critérios de registro → virou `INC-NNN` |
| NM | Near miss real, pego no fluxo normal antes de produzir efeito; sem relevância sistêmica que justifique registro próprio |
| FE | Falha esperada de desenvolvimento: uma proteção ou teste pegou na hora |
| ES | Erro de script de evidência do agente (não do sistema nem do harness) |
| AMB | Ambiente externo, sem relação com o harness |
| LIM | Limitação conhecida de ferramenta, tratada no desenho |
| VH | Violação herdada do repositório original |

## 2. Inventário

| Ocorrência | Etapa | Descrição | Evidência (documento da época) | Impacto observado | Tratamento anterior | Recorrência | Classificação |
|---|---|---|---|---|---|---|---|
| OC-P5-01 | P5 | Ponte com o computador do Igor caiu | [infrastructure/08](../infrastructure/08-infrastructure-summary.md) | Trabalho num clone do fork | Clone equivalente | Baixa | AMB |
| OC-P5-02 | P5 | Verificação funcional do anexo deu 415 (script sem MIME) | infrastructure/08 | Nenhum | Script corrigido | Baixa | ES |
| OC-P5-03 | P5 | Filhos do `tsx`/`esbuild` seriam vistos como processos sem registro | infrastructure/08 | Nenhum (revisão antes da 1ª execução) | Propriedade por grupo de processo | Baixa | NM |
| OC-P5-04 | P5 | Configuração inválida marcava `state=failed` apesar de "nada alterado" | infrastructure/08 | Nenhum (teste OP-17 pegou) | Flag `began` | Baixa | FE |
| OC-P5-05 | P5 | `CLAUDE.md` mandava `kill -9` por porta, `npm install`, `down -v` | infrastructure/08; VIO-040 | Nenhum (ignorado) | Passo 12 | — | VH (contribui para INC-005) |
| OC-P6-01 | P6 | Porta de `BALCAO_WEB_PORT` reaproveitada sem a variável | [isolation/10](../isolation/10-isolation-summary.md) | Nenhum (rodada 1 pegou) | `portSource` em `instance.json` | Baixa | FE |
| OC-P6-02 | P6 | `/x/copia` aceitaria processo de `/x/copia-2` (prefixo de texto) | isolation/10 | Nenhum (revisão) | Raiz + separador | Baixa | NM |
| OC-P6-03 | P6 | `UND_ERR_SOCKET` em cascata no cliente HTTP do teste | isolation/10 | Rodada 1 19/26 | Uma nova tentativa só para transporte, registrada | Média | LIM |
| OC-P6-04 | P6 | ISO-018 (c) aprovou sem corrida | isolation/10 | Rodada com resultado falso | Asserção pelo efeito | — | **INC-002** |
| OC-P6-05 | P6 | Token de admin de A aceito em B | isolation/10 | Só desenvolvimento | `JWT_SECRET` por cópia + ISO-012 | — | **INC-001** |
| OC-P7-01 | P7 | `close` com errno negativo após falha de `spawn` | [gates/08](../gates/08-executor-summary.md) | Nenhum (teste unitário) | Código anulado | Baixa | FE |
| OC-P7-02 | P7 | Zumbis no container pareciam processos vivos | gates/08 | Nenhum (teste) | `alive()` trata `Z` | Baixa | LIM |
| OC-P7-03 | P7 | Argumento com JSON rejeitado como marcador | gates/08 | Nenhum (teste) | Regex restrita | Baixa | FE |
| OC-P7-04 | P7 | Executor não anunciava o início de cada unidade | gates/08 | Nenhum (teste) | Linha `[unidade] executando` | Baixa | FE |
| OC-P7-05 | P7 | Exceção interna sairia com 1 (= violações) | gates/08 | Nenhum (revisão) | `catch` por unidade → 2 | Baixa | NM |
| OC-P7-06 | P7 | `node --test <pasta>` não descobre testes no Node 22 | gates/08 | Nenhum (execução manual) | Script lista os arquivos | Baixa | LIM |
| OC-P7-07 | P7 | `429` do Docker Hub em `pull` concorrente | gates/08 | Uma reexecução | Imagem em cache | Baixa | AMB |
| OC-P8-01 | P8 | `tsconfig` inválido virava violação G1 no tsconfig | [mandatory/10](../gates/mandatory/10-mandatory-gates-summary.md) | Nenhum (cenário G1-ERR-001) | TS5xxx/6xxx → `ERROR` | Baixa | FE |
| OC-P8-02 | P8 | Controle de integridade da G2 acusou opção legítima | mandatory/10 | Nenhum (1ª execução) | Lista explícita | Baixa | FE |
| OC-P8-03 | P8 | `it.skip` não reprova a G3 | mandatory/10; GAP-005 | Nenhum (cenário) | Registrado como gap | Média | Gap (GAP-005), não incidente |
| OC-P8-04 | P8 | `exclude` apagava arestas para `@prisma/client` | mandatory/10 | G4 cega durante o trabalho | `config-depcruise` + canário | — | **INC-003** |
| OC-P8-05 | P8 | Reporter JSON do dependency-cruiser sai 0 com violações | mandatory/10 | Nenhum (integração) | Invólucro | Baixa | LIM |
| OC-P8-06 | P8 | Cenário G4-ERR-001 inócuo | mandatory/10 | 130/131 | Guarda no `apply()` | — | **INC-004** |
| OC-P9-01 | P9 | Correção criou 2 exports sem uso | [remediation/11](../remediation/11-residual-risks-and-gaps.md) | Nenhum (G10 pegou na unidade) | `export` retirado; AP-07 | Média | FE (a G10 funcionou) |
| OC-P9-02 | P9 | 4 testes do harness acoplados a caminhos do código | remediation/11 | Retrabalho | Testes ajustados | **Repetiu no P11** | **INC-006** |
| OC-P9-03 | P9 | Resumo `FAIL — 0 violação(ões)` | remediation/11 | Leitura confusa | Adiado | **Repetiu no P11** | **INC-007** |
| OC-P9-04 | P9 | `npm uninstall` acrescentou 35 `"peer": true` ao lock | remediation/11 | Nenhum (revisão) | Remoção cirúrgica | Média | **INC-005** |
| OC-P9-05 | P9 | 51 falhas `Invalid URL` (URL extraída errada pelo script) | remediation/11 | Nenhum | Script corrigido | Baixa | ES |
| OC-P9-06 | P9 | Agente editou a cópia durante o kit | remediation/11 | Rodada descartada | Kit refeito; AP-17 (`7e65e4c`) | Baixa | NM (o kit detectou; aprendizado já incorporado como AP-17) |
| OC-P11-01 | P11 | G2 `FAIL` com 0 violações quando só a B1 reprovava | [gates/custom/04](../gates/custom/04-remediation-and-regression.md) | Cenário IND falhou | DEC-P11-01 | — | **INC-007** (2ª ocorrência) |
| OC-P11-02 | P11 | Cenário G4-ERR-001 dependia do valor `true` | gates/custom/04 | Nenhum (guarda do INC-004 acusou) | Regex generalizada | — | **INC-006** (manifestação); evidência de efetividade do INC-004 |
| OC-P11-03 | P11 | Playwright × SPA/Blob | gates/custom/04 | Nenhum | `waitUntil: 'commit'` | Baixa | LIM |
| OC-P11-04 | P11 | `npx vitest` na raiz apagou a seed da cópia B | gates/custom/04 | Dados da cópia apagados | Nova seed | — | **INC-008** |
| OC-P11-05 | P11 | Bit de execução do hook se perde no Windows | gates/custom/04 | (previsto) | Aviso na subida | — | **INC-010** (previsão) |
| OC-P11-06 | P11 | ISO-009 reprovou de novo (texto do worker antigo) | gates/custom/04 | 25/26 | Cenário atualizado | — | **INC-006** (reincidência) |
| OC-P12-01 | P12 | Caixa-preta do README sem `API_URL` | [context-engineering/06](../context-engineering/06-instruction-change-log.md) | Nenhum observado | README e `AGENTS.md` corrigidos (`7e65e4c`) | Baixa | NM documental (fator contribuinte hipotético do INC-008) |
| OC-P12-02 | P12 | Agente descreveu `VITE_API_URL` sem abrir o código | context-engineering/06 | Nenhum (revisão própria) | Texto corrigido | Média | NM (indício de padrão, ver [incidentes §5](../incidentes.md#5-padrões-e-aprendizados)) |
| OC-P12-03 | P12 | `check-docs` com 63 falsos positivos na 1ª execução | context-engineering/06 | Nenhum | Heurística corrigida | Baixa | FE |
| OC-P12-04 | P12 | Plano do Passo 3 lido como vigente | context-engineering/06 | Nenhum observado | Notas no topo | Baixa | NM documental |
| OC-P12-05 | P12 | `CLAUDE.md` só com link não carregaria o `AGENTS.md` | context-engineering/06 | Nenhum (antes de implementar) | `@AGENTS.md` | — | **INC-009** |
| OC-P12-06 | P12 | Hook `100644` em `9966cfd`; Git o ignora | context-engineering/06 | Hook inoperante na `main` | Pendente com o Igor | — | **INC-010** |

## 3. Totais

| Classe | Quantidade | Ocorrências |
|---|---|---|
| Viraram incidente | 14 (→ 10 incidentes) | P6-04, P6-05, P8-04, P8-06, P9-02, P9-03, P9-04, P11-01, P11-02, P11-04, P11-05, P11-06, P12-05, P12-06 |
| Falha esperada (FE) | 9 | P5-04, P6-01, P7-01, P7-03, P7-04, P8-01, P8-02, P9-01, P12-03 |
| Near miss não registrado (NM) | 7 | P5-03, P6-02, P7-05, P9-06, P12-01, P12-02, P12-04 |
| Limitação de ferramenta (LIM) | 5 | P6-03, P7-02, P7-06, P8-05, P11-03 |
| Erro de script de evidência (ES) | 2 | P5-02, P9-05 |
| Ambiente externo (AMB) | 2 | P5-01, P7-07 |
| Herdada (VH) | 1 | P5-05 |
| Gap | 1 | P8-03 (GAP-005) |
| **Total investigado** | **41** | — |

## 4. Limitações das fontes

- **Passo 10:** nenhuma ocorrência `OC-P10-*` foi registrada (o relatório do passo previa incluí-las; não existem). Ausência de registro, não prova de que nada aconteceu.
- **Passos 1–4:** sem convenção de ocorrências; erros dessas sessões (só documentação e baseline) não foram anotados.
- **Horas:** nenhum relatório anotou a hora das ocorrências; as datas viram janelas entre commits.
- **Sessões dos agentes:** os registros das conversas não estão disponíveis; quando uma causa depende do que o agente "pensou" (ex.: a hipótese do INC-008), ela fica como hipótese.
- **Evidências brutas** (logs `EVD-P*`) ficam nos pacotes de cada passo, fora do repositório; o fork público tem os documentos da época e os commits.
- As ocorrências foram anotadas pelos próprios agentes que erraram; erros não percebidos por eles não estão aqui (subnotificação provável, R-90).
