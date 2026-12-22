-- SLA de expedição sobre pedidos concluídos, por turno de entrada.
SELECT turno, COUNT(*) AS recebidos, COUNT(enviado) AS expedidos,
       COUNT(*) - COUNT(enviado) AS backlog,
       SUM(situacao = 'Atrasado') AS atrasos,
       ROUND(100.0 * SUM(situacao = 'No prazo') / NULLIF(COUNT(enviado),0),2) AS sla_pct,
       ROUND(AVG(ciclo_min)/60,2) AS ciclo_h,
       ROUND(60.0 * COUNT(enviado) / NULLIF(SUM(CASE WHEN enviado IS NOT NULL THEN separacao_min END),0),2) AS pedidos_h
FROM operacao
GROUP BY turno ORDER BY sla_pct;

-- Localizar o gargalo em pedidos já expedidos.
SELECT turno, ROUND(AVG(fila_min),1) AS fila, ROUND(AVG(separacao_min),1) AS separacao,
       ROUND(AVG(doca_min),1) AS doca
FROM operacao WHERE enviado IS NOT NULL GROUP BY turno;

-- SLA móvel ponderado por volume em sete dias consecutivos de entrada.
WITH diario AS (
    SELECT dia, SUM(situacao = 'No prazo') AS pontuais, COUNT(enviado) AS expedidos
    FROM operacao GROUP BY dia
)
SELECT dia, expedidos, ROUND(100.0 * SUM(pontuais) OVER janela /
       NULLIF(SUM(expedidos) OVER janela,0),2) AS sla_7d
FROM diario WINDOW janela AS (ORDER BY dia ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)
ORDER BY dia;

-- Pendências em ordem de prioridade e SKUs para recontagem.
SELECT pedido, prazo, turno, destino FROM operacao WHERE enviado IS NULL ORDER BY prazo;
SELECT * FROM estoque WHERE diferenca <> 0 OR saldo < minimo ORDER BY ABS(diferenca) DESC;
