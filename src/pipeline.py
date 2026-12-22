"""Gera o banco, audita o fluxo e publica as bases do painel e do BI."""
import json
from pathlib import Path
import sqlite3
import tempfile

import pandas as pd

from gerar import popular, CORTE

RAIZ = Path(__file__).resolve().parents[1]
DADOS = RAIZ / "dados"


def validar(db, base, estoque):
    if db.execute("PRAGMA foreign_key_check").fetchall():
        raise ValueError("Referência inválida")
    if not base.pedido.is_unique or len(base) != db.execute("SELECT COUNT(*) FROM pedidos").fetchone()[0]:
        raise ValueError("Duplicidade ou perda de pedidos")
    fechados = base.dropna(subset=["enviado"])
    tempos = fechados[["fila_min", "separacao_min", "doca_min"]]
    if (tempos < 0).any().any() or not tempos.sum(axis=1).eq(fechados.ciclo_min).all():
        raise ValueError("Sequência de eventos inválida")
    if (estoque.saldo < 0).any() or estoque.saldo.sum() + fechados.unidades.sum() != db.execute(
            "SELECT SUM(quantidade) FROM movimentacoes WHERE pedido IS NULL").fetchone()[0]:
        raise ValueError("Estoque inconsistente")
    erros = db.execute("""
        SELECT COUNT(*) FROM itens i JOIN expedicao e USING(pedido)
        LEFT JOIN movimentacoes m USING(pedido, sku)
        WHERE (e.enviado IS NULL AND m.id IS NOT NULL)
           OR (e.enviado IS NOT NULL AND (m.id IS NULL OR m.quantidade <> -i.unidades))
    """).fetchone()[0]
    if erros:
        raise ValueError("Baixa sem expedição ou quantidade divergente")


def executar():
    DADOS.mkdir(exist_ok=True)
    (RAIZ / "docs").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=DADOS) as temp:
        pasta = Path(temp)
        db = sqlite3.connect(pasta / "logistica.db")
        try:
            db.executescript((RAIZ / "sql/modelo.sql").read_text(encoding="utf8"))
            with db:
                popular(db)
            base = pd.read_sql("SELECT * FROM operacao ORDER BY criado, pedido", db)
            estoque = pd.read_sql("SELECT * FROM estoque ORDER BY sku", db)
            validar(db, base, estoque)
            db.executescript((RAIZ / "sql/analises.sql").read_text(encoding="utf8"))
        finally:
            db.close()
        for campo in ["criado", "prazo", "inicio", "separado", "enviado"]:
            base[campo] = pd.to_datetime(base[campo], errors="raise")
        for campo in ["turno", "destino", "transportadora"]:
            base[campo] = base[campo].str.strip()
        for campo in ["fila_min", "separacao_min", "doca_min", "ciclo_min"]:
            base[campo] = base[campo].astype("Int64")
        base["vencido"] = (base.enviado.isna() & (base.prazo < CORTE)).astype(int)
        base["expedidos"] = base.enviado.notna().astype(int)
        base["pontuais"] = base.situacao.eq("No prazo").astype(int)
        base["trabalho_min"] = base.separacao_min.where(base.enviado.notna(), 0)
        resumo = base.groupby(["dia", "turno", "transportadora"], as_index=False).agg(
            pedidos=("pedido", "size"), expedidos=("expedidos", "sum"), pontuais=("pontuais", "sum"),
            vencidos=("vencido", "sum"), ciclo=("ciclo_min", "sum"), trabalho=("trabalho_min", "sum"))
        for nome, tabela in [("pedidos", base), ("inventario", estoque), ("resumo", resumo)]:
            tabela.to_csv(pasta / f"{nome}.csv", index=False, encoding="utf-8-sig", lineterminator="\n")
        payload = {"pedidos": json.loads(base.to_json(orient="records", date_format="iso")),
                   "estoque": estoque.to_dict("records")}
        (pasta / "base.js").write_text("const base = " + json.dumps(payload, ensure_ascii=False,
                                      separators=(",", ":")) + ";\n", encoding="utf8")
        for arquivo in pasta.iterdir():
            destino = RAIZ / "docs" if arquivo.suffix == ".js" else DADOS
            arquivo.replace(destino / arquivo.name)
        print(resumo.groupby("turno").sum(numeric_only=True))
        print(estoque.saldo.describe())


if __name__ == "__main__":
    executar()
