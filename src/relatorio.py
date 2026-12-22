"""Gera o estudo executivo em PDF a partir da base de pedidos."""
from pathlib import Path
import pandas as pd
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

RAIZ = Path(__file__).resolve().parents[1]


def decimal(n):
    return f"{n:.1f}".replace(".", ",")


def gerar_pdf():
    dados = pd.read_csv(RAIZ / "dados/pedidos.csv")
    expedidos = dados.loc[dados.expedidos == 1]
    tarde = expedidos.loc[expedidos.turno == "Tarde"]
    pico = tarde.dia.between("2026-11-24", "2026-11-29")
    normal, alto = tarde[~pico], tarde[pico]
    diferenca = alto.fila_min.mean() - normal.fila_min.mean()
    atrasos = (expedidos.pontuais == 0).sum()
    atrasos_tarde = (tarde.pontuais == 0).sum()
    pasta = RAIZ / "output/pdf"
    pasta.mkdir(parents=True, exist_ok=True)
    pdf = Canvas(str(pasta / "Estudo-de-caso.pdf"), pagesize=A4, invariant=True)
    pdf.setTitle("LogiControl Analytics | Fila de expedição")
    pdf.setAuthor("LogiControl Analytics")
    roxo, tinta, cinza = "#673FC0", "#1C1832", "#514E68"

    def texto(x, y, msg, tamanho=11, cor=tinta, negrito=False):
        pdf.setFillColor(HexColor(cor))
        pdf.setFont("Helvetica-Bold" if negrito else "Helvetica", tamanho)
        pdf.drawString(x, y, msg)

    pdf.setFillColor(HexColor(tinta))
    pdf.rect(0, 661, 596, 181, fill=1, stroke=0)
    texto(40, 796, "LOGICONTROL    /    ANÁLISE DE EXPEDIÇÃO", 11, "#CBB5FF", True)
    texto(40, 749, f"A espera aumentou {decimal(diferenca)} minutos", 26, "#FFFFFF", True)
    texto(40, 722, "Turno da tarde  |  Novembro de 2026  |  Dados fictícios", 12, "#E9E4F9")
    texto(40, 688, f"Dos {atrasos} pedidos expedidos com atraso, {atrasos_tarde} entraram entre 14h e 22h.", 12, "#FFFFFF")
    texto(40, 622, "O que mudou nos dias de pico?", 18, roxo, True)
    texto(40, 596, "Médias em minutos para pedidos da tarde com expedição concluída.", 11, cinza)
    for x, label in zip([40, 175, 257, 337, 406, 508], ["Entrada", "Expedidos", "SLA", "Fila", "Separação", "Doca"]):
        texto(x, 562, label, 10, cinza, True)
    for y, nome, grupo in [(532, "Demais dias", normal), (502, "24 a 29/11", alto)]:
        valores = [nome, str(len(grupo)), decimal(100*grupo.pontuais.mean())+"%",
                   decimal(grupo.fila_min.mean()), decimal(grupo.separacao_min.mean()), decimal(grupo.doca_min.mean())]
        for x, valor in zip([40, 175, 257, 337, 406, 508], valores):
            texto(x, y, valor, 12, tinta, True)
    for y, grupo, cor in [(466, normal, "#B8A2E4"), (442, alto, roxo)]:
        pdf.setFillColor(HexColor(cor))
        pdf.roundRect(40, y, grupo.fila_min.mean()*2.55, 12, 4, fill=1, stroke=0)
        texto(50+grupo.fila_min.mean()*2.55, y, decimal(grupo.fila_min.mean())+" min", 10, cor=cinza)
    texto(40, 418, "Fila média nos demais dias (acima) e no pico (abaixo).", 10, cinza)
    texto(40, 374, "Onde intervir", 18, roxo, True)
    texto(40, 349, "A espera antes da separação explica a maior parte da diferença no ciclo.")
    texto(40, 332, "O gerador simula esse gargalo. Para validar a hipótese em um CD real, seria preciso")
    texto(40, 315, "medir também a escala da equipe, a disponibilidade de estoque e a liberação de lotes.")
    texto(40, 272, "Piloto proposto para duas semanas", 18, roxo, True)
    for y, titulo, corpo in [
        (240, "Preparação", "Planejamento seleciona tardes com volumes e perfis de itens semelhantes."),
        (207, "Execução", "Supervisão libera lotes menores e prioriza os pedidos mais próximos do prazo."),
        (174, "Avaliação", "BI compara fila e SLA com a referência e verifica erros e horas extras.")]:
        texto(40, y, titulo, 10, tinta, True)
        texto(119, y, corpo, 10, cinza)
    texto(40, 127, "Critério para ampliar o piloto", 12, tinta, True)
    texto(40, 106, "Fila média de até 110 minutos e melhora de SLA, sem elevar erros ou horas extras.")
    texto(40, 68, "Fonte: dados/pedidos.csv. Corte em 01/12/2026 às 00h. SLA = expedidos em até 4 h / expedidos.", 9, cinza)
    texto(40, 49, "As metas são hipóteses de trabalho. O piloto ainda não foi executado.", 9, cinza)
    pdf.save()


if __name__ == "__main__":
    gerar_pdf()
