// Posições ilustrativas de uma frota de transferência entre centros de distribuição.
// Cada ponto contém município, UF, longitude e latitude aproximadas.
const origem = ["Campinas","SP",-47.06,-22.91];
const frota = [
  ["LC-204","Via Norte","Em trânsito",[
    origem,["Ribeirão Preto","SP",-47.81,-21.17],["Uberaba","MG",-47.93,-19.75],
    ["Uberlândia","MG",-48.28,-18.92],["Goiânia","GO",-49.25,-16.68],
    ["Porangatu","GO",-49.15,-13.44],["Gurupi","TO",-49.07,-11.73],["Palmas","TO",-48.33,-10.18]],"02/12 · 08h30"],
  ["LC-117","Ponte Express","Em trânsito",[
    origem,["Atibaia","SP",-46.55,-23.12],["Pouso Alegre","MG",-45.93,-22.23],
    ["Betim","MG",-44.20,-19.97],["Belo Horizonte","MG",-43.94,-19.92],
    ["Montes Claros","MG",-43.86,-16.73],["Vitória da Conquista","BA",-40.84,-14.86],["Salvador","BA",-38.51,-12.97]],"02/12 · 12h10"],
  ["LC-083","Carga Sul","Atrasado",[
    origem,["Sorocaba","SP",-47.46,-23.5],["Registro","SP",-47.84,-24.49],
    ["Curitiba","PR",-49.27,-25.43],["Joinville","SC",-48.85,-26.30],
    ["Florianópolis","SC",-48.55,-27.59],["Criciúma","SC",-49.37,-28.68],["Porto Alegre","RS",-51.23,-30.03]],"01/12 · 10h45"],
  ["LC-312","Rota Azul","Em trânsito",[
    origem,["Bauru","SP",-49.07,-22.32],["Araçatuba","SP",-50.43,-21.21],
    ["Três Lagoas","MS",-51.70,-20.75],["Campo Grande","MS",-54.62,-20.47],
    ["Coxim","MS",-54.76,-18.51],["Rondonópolis","MT",-54.64,-16.47],["Cuiabá","MT",-56.10,-15.60]],"01/12 · 19h20"],
  ["LC-059","Via Norte","Em parada",[
    ["Anápolis","GO",-48.95,-16.33],["Uruaçu","GO",-49.14,-14.52],["Gurupi","TO",-49.07,-11.73],
    ["Paraíso do Tocantins","TO",-48.78,-10.17],["Araguaína","TO",-48.21,-7.19],
    ["Estreito","MA",-47.45,-6.56],["Imperatriz","MA",-47.48,-5.53],["Belém","PA",-48.49,-1.46]],"02/12 · 06h00"],
  ["LC-428","Ponte Express","Em trânsito",[
    ["Salvador","BA",-38.51,-12.97],["Alagoinhas","BA",-38.42,-12.14],["Aracaju","SE",-37.07,-10.91],
    ["Propriá","SE",-36.84,-10.21],["Maceió","AL",-35.74,-9.65],
    ["Recife","PE",-34.88,-8.05],["João Pessoa","PB",-34.86,-7.12],["Natal","RN",-35.21,-5.79]],"01/12 · 15h15"],
  ["LC-265","Rota Azul","Em trânsito",[
    ["Cuiabá","MT",-56.10,-15.60],["Cáceres","MT",-57.68,-16.07],["Pontes e Lacerda","MT",-59.34,-15.22],
    ["Vilhena","RO",-60.15,-12.74],["Ji-Paraná","RO",-61.95,-10.88],
    ["Ariquemes","RO",-63.04,-9.91],["Porto Velho","RO",-63.90,-8.76],["Rio Branco","AC",-67.81,-9.97]],"02/12 · 10h40"],
  ["LC-196","Carga Sul","Atrasado",[
    ["Fortaleza","CE",-38.54,-3.72],["Sobral","CE",-40.35,-3.69],["Piripiri","PI",-41.78,-4.27],
    ["Campo Maior","PI",-42.17,-4.82],["Teresina","PI",-42.80,-5.09],
    ["Caxias","MA",-43.35,-4.86],["Itapecuru Mirim","MA",-44.36,-3.39],["São Luís","MA",-44.30,-2.53]],"01/12 · 14h50"]
];
const siglas = {
  11:["RO",-63,-11.7],12:["AC",-70,-9],13:["AM",-64,-4],14:["RR",-61,2],
  15:["PA",-53,-4],16:["AP",-51.6,1.4],17:["TO",-48.2,-9.2],21:["MA",-45.4,-5.1],
  22:["PI",-42.8,-7.6],23:["CE",-39.5,-5.2],24:["RN",-36.8,-5.8],25:["PB",-36.8,-7.2],
  26:["PE",-38,-8.4],27:["AL",-36.7,-9.6],28:["SE",-37.5,-10.7],29:["BA",-41.5,-12.5],
  31:["MG",-44.4,-18],32:["ES",-40.5,-19.5],33:["RJ",-42.5,-22.4],35:["SP",-49.5,-22.1],
  41:["PR",-51.5,-24.8],42:["SC",-50.6,-27.2],43:["RS",-53,-29.7],50:["MS",-55,-20.8],
  51:["MT",-56,-12.8],52:["GO",-50,-15.8],53:["DF",-47.8,-15.8]
};
