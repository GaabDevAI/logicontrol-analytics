# LogiControl Analytics

**Torre de controle de transporte e expedição** para estudar como um centro de distribuição pode localizar veículos, priorizar pendências e investigar atrasos.

[Abrir o painel interativo](https://gaabdevai.github.io/logicontrol-analytics/) · [Baixar o Excel](outputs/logicontrol/Operacao.xlsx?raw=true) · [Ver estudo de caso](output/pdf/Estudo-de-caso.pdf) · [Explorar o Power BI](powerbi/)

[![Frota em oito rotas simuladas pelo Brasil](imagens/frota.png)](https://gaabdevai.github.io/logicontrol-analytics/)

> Projeto educacional desenvolvido com assistência de IA. Pedidos, transportadoras, metas, veículos e posições são fictícios. O cenário representa novembro de 2026, com corte em 1º de dezembro às 00h de Brasília. A geometria dos estados vem do IBGE.

## Explore a operação

| Tarefa | Como fazer |
| --- | --- |
| Localizar uma transferência | Na aba **Frota**, selecione **LC-083**. O destaque muda para Santa Catarina. Confira Joinville, destino e previsão de chegada. Percorra os pontos com os botões de menos e mais no detalhe. |
| Priorizar a fila | Em **Pedidos**, selecione **Pendente** e exporte o CSV. A lista segue a ordem de entrada e os prazos são de quatro horas. |
| Conferir inventário | Selecione **Divergência** em **Inventário**. No Excel, escolha o SKU LC-003 em Resumo!B17 e compare 55 unidades no sistema com 50 na contagem. |
| Investigar o pico | Abra **Estudo de caso** e aplique o filtro da tarde. Compare os tempos de fila, separação e doca com o mês completo. |

A frota ilustra transferências entre centros de distribuição em oito viagens independentes dos pedidos de e-commerce. A linha contínua indica o trecho percorrido e a tracejada, o planejado. O mapa liga municípios por segmentos aproximados. As posições são estáticas e não utilizam GPS.

## O que aconteceu com o SLA?

![Análise de SLA, backlog, ciclo e desempenho por turno](imagens/painel.png)

Dos **6.033 pedidos**, 5.996 foram expedidos. Desses, 5.441 saíram em até quatro horas, para um SLA de **90,7%** diante da meta simulada de 95%. Os outros 555 saíram atrasados. No corte, 37 pedidos aguardavam expedição, todos dentro do prazo.

| Pedidos recebidos à tarde | Expedidos | SLA | Fila média | Separação média | Doca média |
| --- | ---: | ---: | ---: | ---: | ---: |
| Demais dias | 1.384 | 90,2% | 103,3 min | 20,5 min | 61,8 min |
| De 24 a 29/11 | 566 | 60,1% | 149,3 min | 20,1 min | 60,0 min |

O gerador aumenta a demanda e a espera antes da separação no pico. Esse atraso programado permite testar se o diagnóstico identifica a etapa correta. O [plano de ação](output/pdf/Estudo-de-caso.pdf) propõe comparar lotes menores durante duas semanas e monitorar fila, SLA, erros e horas extras. O piloto é uma proposta. Nenhuma economia ou melhora foi observada em uma operação real.

## Como os dados chegam ao painel

1. [Python](src/gerar.py) simula pedidos, itens e eventos em ordem cronológica de entrada com semente fixa.
2. [SQLite](sql/modelo.sql) aplica chaves, relacionamentos e regras de integridade. A visão `operacao` agrega os itens antes de juntar os pedidos às expedições. Assim, três produtos no mesmo pedido contam como uma expedição.
3. [Pandas](src/pipeline.py) padroniza textos e datas, verifica duplicatas e baixas de estoque e publica os CSVs e a base do painel. [Consultas SQL](sql/analises.sql) calculam resultados por turno, fila de pendências e SLA móvel ponderado de sete dias.
4. [Excel](outputs/logicontrol/Operacao.xlsx) usa SOMASES, CONT.SES, PROCX e uma tabela dinâmica por transportadora e turno. O [Power BI](powerbi/LogiControl.pbip) traz as 360 linhas agregadas em uma tabela DAX, oito medidas e dez visuais.
5. [JavaScript](docs/painel.js) recalcula os indicadores sobre os pedidos filtrados no navegador. O [mapa](docs/mapa.js) usa as [viagens simuladas](docs/frota.js) e as [malhas estaduais simplificadas do IBGE](https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF).

## Reproduzir e verificar

Para usar o painel offline, baixe e extraia o repositório e abra `docs/index.html`. Mantenha os arquivos da pasta juntos. Para reproduzir os dados, use Python 3.12 com SQLite 3.38 ou superior. No PowerShell, a partir da raiz do projeto, execute os comandos abaixo.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe src/pipeline.py
.\.venv\Scripts\python.exe src/atualizar_bi.py
.\.venv\Scripts\python.exe src/relatorio.py
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

O primeiro script substitui o banco e os CSVs em `dados/` e o arquivo `docs/base.js`. O segundo sincroniza a tabela do Power BI e o terceiro recria o PDF. Os testes verificam a fronteira de quatro horas, pedidos com vários itens, integridade do banco e equivalência dos dados do painel e do Power BI. A planilha, as imagens e o texto do caso são versões do cenário de referência. Se alterar a simulação, atualize esses materiais.

### Conferência rápida em SQL

Abra [logistica.db](dados/logistica.db) em um cliente SQLite e execute a consulta abaixo. O resultado esperado é 362 atrasos à tarde, 105 de manhã e 88 à noite.

```sql
SELECT turno, COUNT(*) AS atrasos
FROM operacao
WHERE situacao = 'Atrasado'
GROUP BY turno
ORDER BY atrasos DESC;
```

## Critérios de cálculo

- **Turno de entrada** segue o horário local. Manhã das 06h às 14h, tarde das 14h às 22h e noite das 22h às 06h. O fim de cada intervalo pertence ao turno seguinte.
- **SLA** divide as expedições em até 240 minutos pelo total expedido. **Atrasos** incluem só as expedições acima de 240 minutos. O gráfico de situação usa todos os pedidos como denominador.
- **Backlog** conta os pedidos sem saída no corte, por data de entrada. O filtro de datas seleciona pedidos recebidos no período e mantém o mesmo corte.
- **Lead time** soma fila, separação e espera na doca. O mês teve média de 2,94 horas entre entrada e saída dos concluídos.
- **Produtividade** divide expedições pelas horas de separação acumuladas dos mesmos pedidos. Mede produção por hora de trabalho direto. Há pedidos processados em paralelo.
- **Saldo** soma entradas e baixas na saída. A divergência é a contagem física menos o saldo. Três dos 24 SKUs têm diferença. O mínimo simulado é de 150 unidades.

## Abrir no Excel e no Power BI

**Excel.** A consulta por SKU usa PROCX nas versões recentes e recorre a ÍNDICE e CORRESP no Excel 2013. Em Resumo, C13 altera a meta e B17 escolhe o produto. Em uma instalação com Power Query, crie um parâmetro de texto `PastaDados` com o caminho absoluto da pasta `dados`, sem barra final. Crie uma consulta nula, cole [Operacao.pq](excel/Operacao.pq) no Editor Avançado e carregue em outra aba. A consulta é fornecida separadamente. A planilha já contém os dados necessários. Para renovar o mesmo cenário, copie os valores importados para Operação!B7:J366 e atualize a tabela dinâmica.

**Power BI.** Extraia a pasta `powerbi` inteira em um caminho curto e abra `LogiControl.pbip` no Power BI Desktop com suporte a projetos PBIP e PBIR. Clique em **Atualizar** para materializar os dados incorporados. Selecione Tarde e confira 1.960 recebidos e 362 atrasos. O [modelo](powerbi/LogiControl.SemanticModel/model.bim) incorpora os dados em `DATATABLE` para funcionar sem uma conexão externa. A consulta M em [Operacao.pq](excel/Operacao.pq) permite importar o CSV separadamente para conferência pelo Power Query. O botão Atualizar recalcula a tabela incorporada. Para atualizar o cenário após modificar o gerador, sincronize o modelo com o CSV usando `python src/atualizar_bi.py` antes de abrir o projeto. [Estrutura do relatório](https://learn.microsoft.com/pt-br/power-bi/developer/projects/projects-report) · [Modelo semântico](https://learn.microsoft.com/pt-br/power-bi/developer/projects/projects-dataset)

A validação automatizada compara o conteúdo incorporado com o CSV e verifica os cálculos do cenário. No Excel 2013, a conferência dos 24 SKUs e a atualização da tabela dinâmica passaram no teste com uma cópia da planilha. O resumo e a tabela dinâmica registraram 5.996 expedições e ambos passaram a 5.997 ao acrescentar uma expedição de teste. Os 17 arquivos com esquema do projeto Power BI passaram pela validação dos esquemas JSON da Microsoft. As oito medidas foram executadas no mecanismo do Power BI Desktop. Os resultados gerais e as contagens por turno coincidiram com o SQLite. A apresentação visual dos gráficos ainda requer conferência no aplicativo.
