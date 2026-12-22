import base64
import json
import sqlite3
import unittest
import zlib
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


class Operacao(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.executescript((RAIZ / "sql/modelo.sql").read_text(encoding="utf8"))

    def test_limite_e_itens_multiplos(self):
        self.db.executescript("""
            INSERT INTO transportadoras VALUES (1,'Teste');
            INSERT INTO produtos VALUES ('a','A','X',1), ('b','B','X',1);
            INSERT INTO pedidos VALUES (1,'2026-11-01 10:00','2026-11-01 14:00','Manhã','Santos',1);
            INSERT INTO itens VALUES (1,'a',2), (1,'b',1);
            INSERT INTO expedicao VALUES (1,'2026-11-01 11:00','2026-11-01 12:00','2026-11-01 14:00');
        """)
        sql = "SELECT unidades, situacao, ciclo_min FROM operacao"
        self.assertEqual(self.db.execute(sql).fetchall(), [(3, "No prazo", 240)])
        self.db.execute("UPDATE expedicao SET enviado='2026-11-01 14:01'")
        self.assertEqual(self.db.execute(sql).fetchone(), (3, "Atrasado", 241))
        self.db.execute("UPDATE expedicao SET enviado=NULL")
        self.assertEqual(self.db.execute(sql).fetchone(), (3, "Pendente", None))

    def test_base_powerbi(self):
        arquivo = RAIZ / "powerbi/LogiControl.SemanticModel/model.bim"
        tabela = json.loads(arquivo.read_text(encoding="utf8"))["model"]["tables"][0]
        linha = tabela["partitions"][0]["source"]["expression"][1]
        dados = zlib.decompress(base64.b64decode(linha.split('"')[1]), -15)
        self.assertEqual(dados, (RAIZ / "dados/resumo.csv").read_bytes())

    def test_painel_confere_com_banco(self):
        arquivo = (RAIZ / "docs/base.js").read_text(encoding="utf8")
        dados = json.loads(arquivo.removeprefix("const base = ").strip().removesuffix(";"))
        banco = sqlite3.connect((RAIZ / "dados/logistica.db").as_uri()+"?mode=ro", uri=True)
        self.addCleanup(banco.close)
        self.assertEqual(banco.execute("PRAGMA integrity_check").fetchone()[0], "ok")
        self.assertFalse(banco.execute("PRAGMA foreign_key_check").fetchall())
        sql = "SELECT pedido, situacao, unidades, ciclo_min FROM operacao ORDER BY pedido"
        self.assertEqual(banco.execute(sql).fetchall(), [
            (p["pedido"], p["situacao"], p["unidades"], p["ciclo_min"]) for p in dados["pedidos"]])
        self.assertEqual(banco.execute("SELECT SUM(saldo) FROM estoque").fetchone()[0],
                         sum(p["saldo"] for p in dados["estoque"]))
