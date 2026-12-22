"""Simula um CD com fluxo contínuo. Todos os nomes e eventos são fictícios."""
from datetime import datetime, timedelta
from random import Random

INICIO = datetime(2026, 11, 1)
CORTE = datetime(2026, 12, 1)
TURNOS = ("Manhã", "Tarde", "Noite")
ROTAS = ("Via Norte", "Rota Azul", "Carga Sul", "Ponte Express")
CATALOGO = {
    "Tecnologia": ["Mouse", "Teclado", "Hub USB", "Webcam", "Carregador", "Headset"],
    "Casa": ["Luminária", "Organizador", "Garrafa", "Caneca", "Travesseiro", "Toalha"],
    "Esporte": ["Squeeze", "Corda", "Halter", "Faixa", "Bola", "Colchonete"],
    "Acessórios": ["Mochila", "Estojo", "Carteira", "Bolsa", "Cinto", "Boné"],
}


def data(valor):
    return valor.isoformat(" ", timespec="minutes") if valor < CORTE else None


def popular(db):
    rng = Random(202611)
    produtos = [(f"LC-{i:03}", nome, grupo, 150) for i, (nome, grupo) in enumerate(
        ((nome, grupo) for grupo, lista in CATALOGO.items() for nome in lista), 1)]
    skus = [p[0] for p in produtos]
    db.executemany("INSERT INTO produtos VALUES (?,?,?,?)", produtos)
    db.executemany("INSERT INTO transportadoras VALUES (?,?)", enumerate(ROTAS, 1))
    saldos = {sku: rng.randint(900, 1150) for sku in skus}
    db.executemany("INSERT INTO movimentacoes(momento, sku, quantidade) VALUES (?,?,?)",
                   [(data(INICIO), sku, qtd) for sku, qtd in saldos.items()])
    pedido = 10000
    for dia in range(30):
        pico = 23 <= dia <= 28
        volume = rng.randint(145, 205) + (110 if pico else 0)
        for minuto in sorted(rng.choices(range(1440), k=volume)):
            pedido += 1
            entrada = INICIO + timedelta(days=dia, minutes=minuto)
            turno = TURNOS[((entrada.hour - 6) % 24) // 8]
            rota = rng.randint(1, 4)
            cidade = rng.choice(["Santos", "Campinas", "Sorocaba", "Curitiba", "São Paulo"])
            db.execute("INSERT INTO pedidos VALUES (?,?,?,?,?,?)",
                       (pedido, data(entrada), (entrada + timedelta(hours=4)).isoformat(" ", "minutes"),
                        turno, cidade, rota))
            cesta = [(pedido, sku, rng.randint(1, 3))
                     for sku in rng.sample(skus, rng.choice([1, 1, 2, 2, 3]))]
            db.executemany("INSERT INTO itens VALUES (?,?,?)", cesta)
            fila = rng.randint(12, 108) + int(rng.expovariate(1/24))
            if turno == "Tarde":
                fila += 65 if pico else 18
            inicio = entrada + timedelta(minutes=fila)
            separado = inicio + timedelta(minutes=7 + 3 * len(cesta) + rng.randint(1, 15))
            envio = separado + timedelta(minutes=rng.randint(15, 88) + 4 * rota)
            db.execute("INSERT INTO expedicao VALUES (?,?,?,?)",
                       (pedido, data(inicio), data(separado), data(envio)))
            if envio < CORTE:
                for _, sku, qtd in cesta:
                    saldos[sku] -= qtd
                    db.execute("INSERT INTO movimentacoes(momento, sku, pedido, quantidade) VALUES (?,?,?,?)",
                               (data(envio), sku, pedido, -qtd))
    db.executemany("INSERT INTO inventario VALUES (?,?)",
                   [(sku, qtd + {2: -5, 9: 3, 17: -2}.get(i, 0))
                    for i, (sku, qtd) in enumerate(saldos.items())])
