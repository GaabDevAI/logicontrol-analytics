PRAGMA foreign_keys = ON;
CREATE TABLE produtos (
    sku TEXT PRIMARY KEY,
    produto TEXT NOT NULL,
    categoria TEXT NOT NULL,
    minimo INTEGER NOT NULL CHECK(minimo >= 0)
);
CREATE TABLE transportadoras (
    id INTEGER PRIMARY KEY,
    nome TEXT NOT NULL UNIQUE
);
CREATE TABLE pedidos (
    pedido INTEGER PRIMARY KEY,
    criado TEXT NOT NULL,
    prazo TEXT NOT NULL CHECK(prazo > criado),
    turno TEXT NOT NULL CHECK(turno IN ('Manhã','Tarde','Noite')),
    destino TEXT NOT NULL,
    transportadora_id INTEGER NOT NULL REFERENCES transportadoras
);
CREATE TABLE itens (
    pedido INTEGER REFERENCES pedidos,
    sku TEXT REFERENCES produtos,
    unidades INTEGER NOT NULL CHECK(unidades > 0),
    PRIMARY KEY(pedido, sku)
);
CREATE TABLE expedicao (
    pedido INTEGER PRIMARY KEY REFERENCES pedidos,
    inicio TEXT,
    separado TEXT,
    enviado TEXT,
    CHECK(separado IS NULL OR (inicio IS NOT NULL AND separado >= inicio)),
    CHECK(enviado IS NULL OR (separado IS NOT NULL AND enviado >= separado))
);
CREATE TABLE movimentacoes (
    id INTEGER PRIMARY KEY,
    momento TEXT NOT NULL,
    sku TEXT NOT NULL REFERENCES produtos,
    pedido INTEGER,
    quantidade INTEGER NOT NULL,
    FOREIGN KEY(pedido,sku) REFERENCES itens,
    CHECK((pedido IS NULL AND quantidade > 0) OR (pedido IS NOT NULL AND quantidade < 0)),
    UNIQUE(pedido,sku)
);
CREATE TABLE inventario (
    sku TEXT PRIMARY KEY REFERENCES produtos,
    contado INTEGER NOT NULL CHECK(contado >= 0)
);
CREATE INDEX por_produto ON movimentacoes(sku, momento);
CREATE INDEX por_data ON pedidos(criado);

CREATE VIEW estoque AS
SELECT sku, produto, categoria, minimo, SUM(quantidade) AS saldo,
       contado, contado - SUM(quantidade) AS diferenca
FROM produtos JOIN movimentacoes USING(sku) JOIN inventario USING(sku)
GROUP BY sku, produto, categoria, minimo, contado;

-- Consolidar os itens antes do JOIN evita contar duas vezes um pedido de vários SKUs.
CREATE VIEW operacao AS
WITH volumes AS (
    SELECT pedido, SUM(unidades) AS unidades FROM itens GROUP BY pedido
)
SELECT pedido, date(criado) AS dia, turno, nome AS transportadora, destino,
       unidades, criado, prazo, inicio, separado, enviado,
       CASE WHEN enviado IS NULL THEN 'Pendente'
            WHEN enviado <= prazo THEN 'No prazo' ELSE 'Atrasado' END AS situacao,
       (unixepoch(inicio) - unixepoch(criado))/60 AS fila_min,
       (unixepoch(separado) - unixepoch(inicio))/60 AS separacao_min,
       (unixepoch(enviado) - unixepoch(separado))/60 AS doca_min,
       (unixepoch(enviado) - unixepoch(criado))/60 AS ciclo_min
FROM pedidos JOIN expedicao USING(pedido) JOIN volumes USING(pedido)
JOIN transportadoras ON transportadoras.id = pedidos.transportadora_id;
