"""Sincroniza a tabela calculada do Power BI com a agregação de pedidos."""
import csv
import json
from pathlib import Path
from tempfile import NamedTemporaryFile

RAIZ = Path(__file__).resolve().parents[1]
MODELO = RAIZ / "powerbi/LogiControl.SemanticModel/model.bim"


def atualizar():
    modelo = json.loads(MODELO.read_text(encoding="utf-8"))
    tabela = next(t for t in modelo["model"]["tables"] if t["name"] == "Operacao")
    colunas = tabela["columns"]
    campos = [coluna["name"] for coluna in colunas]
    tipos = {"string": "STRING", "int64": "INTEGER"}
    expressao = ["DATATABLE("]
    for coluna in colunas:
        expressao.append(f'    "{coluna["name"]}", {tipos[coluna["dataType"]]},')
    linhas = []
    with (RAIZ / "dados/resumo.csv").open(encoding="utf-8-sig", newline="") as arquivo:
        dados = csv.reader(arquivo)
        if next(dados) != campos:
            raise ValueError("O cabeçalho do resumo difere do modelo.")
        for registro in dados:
            valores = []
            for valor, coluna in zip(registro, colunas, strict=True):
                if coluna["dataType"] == "string":
                    valores.append('"' + valor.replace('"', '""') + '"')
                else:
                    valores.append(str(int(valor)))
            linhas.append("        { " + ", ".join(valores) + " }")
    if not linhas:
        raise ValueError("O resumo está vazio.")
    expressao.append("    {")
    expressao.extend(linha + "," for linha in linhas[:-1])
    expressao.extend([linhas[-1], "    }", ")"])
    tabela["partitions"][0]["source"] = {"type": "calculated", "expression": expressao}
    with NamedTemporaryFile(mode="w", encoding="utf-8", newline="\n", dir=MODELO.parent,
                            suffix=".tmp", delete=False) as saida:
        json.dump(modelo, saida, ensure_ascii=False, indent=2)
        saida.write("\n")
    Path(saida.name).replace(MODELO)
    print(f"Power BI atualizado com {len(linhas)} linhas.")


if __name__ == "__main__":
    atualizar()
