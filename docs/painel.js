"use strict";
const el = id => document.getElementById(id);
const paginas = {frota:"Monitoramento de frota", geral:"Expedição", pedidos:"Pedidos", inventario:"Inventário", caso:"Estudo de caso"};
const cores = ["#aa84ff","#57e2c2","#ff849f","#79baff"];
const icones = [
  "M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M8 4l9 5",
  "M21 12a9 9 0 1 1-9-9 M8 11l4 4 9-11",
  "M12 8v5l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  "M5 4h14v4l-5 4 5 4v4H5v-4l5-4-5-4z"
];
const num = (n, casas=0) => n.toLocaleString("pt-BR",{minimumFractionDigits:casas,maximumFractionDigits:casas});
const pct = (n,d) => d ? num(100*n/d,1)+"%" : "—";
const media = (n,d) => d ? num(n/d,1) : "—";
const soma = (lista,chave) => lista.reduce((s,item)=>s+item[chave],0);
const tabela = (cols,linhas) => `<div class="roll"><table><thead><tr>${cols.map(c=>`<th>${c}</th>`).join("")}</tr></thead>
  <tbody>${linhas.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
let aba, pagina=0, metrica="SLA", registros=[], dias=[];
for(const nome of [...new Set(base.pedidos.map(p=>p.transportadora))].sort()){
  el("rota").add(new Option(nome,nome));
}

function resumo(lista){
  const enviados=lista.filter(p=>p.expedidos);
  const total=lista.length, fim=enviados.length, prazo=soma(enviados,"pontuais");
  const ciclo=soma(enviados,"ciclo_min"), trabalho=soma(enviados,"trabalho_min");
  return {total,fim,prazo,atrasos:fim-prazo,pendentes:total-fim, SLA:fim?100*prazo/fim:null,
    Volume:total, Atrasos:fim-prazo, media:fim?ciclo/fim:null, produtividade:media(60*fim,trabalho),
    fila:media(soma(enviados,"fila_min"),fim), doca:media(soma(enviados,"doca_min"),fim),
    separacao:media(trabalho,fim)};
}

function cartao(i,titulo,valor,nota,serie){
  const min=Math.min(...serie), delta=Math.max(...serie)-min;
  const pontos=serie.map((n,j)=>[100*j/(serie.length-1),33-29*(n-min)/(delta||1)].join(","));
  const linha=serie.length>1?`<svg class="spark" viewBox="0 0 102 38" aria-hidden="true">
    <polyline points="${pontos.join(" ")}" fill="none" stroke="${cores[i]}" stroke-linejoin="round" stroke-width="2"/></svg>`:"";
  return `<article class="card"><div class="linha"><span>${titulo}</span><div class="icone" style="color:${cores[i]}"><svg viewBox="0 0 24 24"><path d="${icones[i]}"/></svg></div></div>
    <strong>${valor}</strong>${linha}<div class="nota">${nota}</div></article>`;
}

function grafico(){
  const area=el("grafico");
  if(!area) return;
  const w=area.clientWidth, h=area.clientHeight, x0=44, largura=w-x0-16, altura=h-40;
  const serie=dias.map(d=>d[metrica]);
  const sla=metrica==="SLA";
  const piso=sla?Math.max(0,Math.floor((Math.min(...serie,90)-1)/10)*10):0;
  const teto=sla?100:Math.max(4,Math.ceil(Math.max(...serie)/4)*4);
  const x=i=>x0+largura*(dias.length===1 ? 0.5 : i/(dias.length-1));
  const y=v=>10+altura*(teto-v)/(teto-piso);
  const pontos=serie.map((v,i)=>[x(i),y(v)].join(",")).join(" ");
  let svg=`<defs><linearGradient id="cor" x2="0" y2="1"><stop stop-color="#965cff" stop-opacity=".47"/><stop offset="1" stop-color="#965cff" stop-opacity=".01"/></linearGradient></defs>`;
  for(let i=0;i<=4;i++){
    const n=piso+i*(teto-piso)/4;
    svg+=`<path d="M${x0} ${y(n)}h${largura}" stroke="#333143"/><text x="0" y="${y(n)+4}">${num(n,n%1?1:0)}${sla?"%":""}</text>`;
  }
  if(sla) svg+=`<path d="M${x0} ${y(95)}h${largura}" stroke="#55dfc3" stroke-dasharray="6 5"/>`;
  svg+=`<polygon points="${x(0)},${y(piso)} ${pontos} ${x(dias.length-1)},${y(piso)}" fill="url(#cor)"/>
  <polyline points="${pontos}" fill="none" stroke="#ae87ff" stroke-width="3" stroke-linejoin="round"/>`;
  dias.forEach((d,i)=>{
    svg+=`<circle cx="${x(i)}" cy="${y(serie[i])}" r="3.3" fill="#c3a8ff" stroke="#32234c"/>`;
    if(i%Math.ceil(dias.length/Math.max(2,Math.floor(largura/60)))===0)
      svg+=`<text x="${x(i)}" y="${h-3}" text-anchor="middle">${d.dia.slice(-2)}/11</text>`;
  });
  area.innerHTML=`<svg role="img" aria-label="${metrica} por dia de entrada">${svg}</svg><div hidden class="tooltip"></div>`;
  const tip=area.lastElementChild;
  area.onpointermove=e=>{
    const i=Math.max(0,Math.min(dias.length-1,Math.round((e.clientX-area.getBoundingClientRect().left-x0)/largura*(dias.length-1))));
    tip.hidden=false;
    tip.textContent=`${dias[i].dia.slice(-2)}/11 · ${num(serie[i],sla?1:0)}${sla?"%":" pedidos"}`;
    tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)+9))+"px";
  };
  area.onpointerleave=()=>tip.hidden=true;
}

function geral(){
  const r=resumo(registros);
  dias=[...new Set(registros.map(p=>p.dia))].map(dia=>({dia,...resumo(registros.filter(p=>p.dia===dia))}));
  const grupos=[...new Set(registros.map(p=>p.turno))].map(t=>[t,resumo(registros.filter(p=>p.turno===t))]);
  const estados=[["No prazo",r.prazo,cores[0]],["Atrasados",r.atrasos,cores[2]],["Pendentes",r.pendentes,cores[3]]];
  const cor=`conic-gradient(${cores[0]} 0 ${360*r.prazo/r.total}deg,${cores[2]} 0 ${360*r.fim/r.total}deg,${cores[3]} 0)`;
  el("conteudo").innerHTML=`<div class="cards">
    ${cartao(0,"Pedidos",num(r.total),num(r.fim)+" expedidos",dias.map(d=>d.total))}
    ${cartao(1,"SLA de expedição",pct(r.prazo,r.fim),"Meta de 95% em até 4 h",dias.map(d=>d.SLA))}
    ${cartao(2,"Lead time",r.fim?num(r.media/60,2)+" h":"—","Da entrada à expedição",dias.map(d=>d.media))}
    ${cartao(3,"Backlog",num(r.pendentes),soma(registros,"vencido")+" com prazo vencido",dias.map(d=>d.pendentes))}
  </div>
  <div class="graficos"><article><div class="linha"><h2>Evolução diária</h2><div class="segmentos">
    ${["SLA","Volume","Atrasos"].map(m=>`<button class="${m===metrica?"ativo":""}" aria-pressed="${m===metrica}">${m}</button>`).join("")}
  </div></div><div class="chart" id="grafico"></div>
  <div class="legenda"><i></i>${{SLA:"SLA por dia de entrada",Volume:"Pedidos recebidos",Atrasos:"Expedidos após o prazo"}[metrica]}${metrica==="SLA"?"<em></em> Meta de 95%":""}</div></article>
  <article><h2>Situação dos pedidos</h2><div class="anel" style="background:${cor}"><div><b>${num(r.total)}</b><span class="nota">pedidos</span></div></div>
  ${estados.map(([s,v,c])=>`<div class="status"><div class="legenda"><i style="background:${c}"></i>${s}</div><b>${num(v)}</b><span>${pct(v,r.total)}</span></div>`).join("")}</article></div>
  <article><div class="linha"><h2>Desempenho por turno</h2><a href="#pedidos">Ver pedidos</a></div>
  ${tabela(["Entrada","Pedidos","Atrasos","SLA","Fila (min)","Separação (min)","Doca (min)","Pedidos/h de separação"],grupos.map(([t,g])=>[t,num(g.total),g.atrasos,
    `<span class="${g.SLA>=95?"bom":"alerta"}">${pct(g.prazo,g.fim)}</span>`,g.fila,g.separacao,g.doca,g.produtividade]))}
  <p class="nota" style="margin-top:15px">SLA, tempos médios e produtividade consideram os pedidos expedidos. O backlog reflete a posição no corte.</p></article>`;
  document.querySelectorAll(".segmentos button").forEach(btn=>btn.onclick=()=>{metrica=btn.textContent;geral()});
  grafico();
}

function listar(estoque){
  const termo=el("termo").value.toLowerCase().trim();
  const estado=el("estado").value;
  registros=registros.filter(p=>{
    const texto=estoque?[p.sku,p.produto,p.categoria]:[p.pedido,p.destino];
    const filtro=estoque?(!estado||(estado==="Divergência"?p.diferenca!==0:p.saldo<p.minimo)):(!estado||estado===p.situacao);
    return filtro && texto.join(" ").toLowerCase().includes(termo);
  });
  const lote=registros.slice(pagina*12,pagina*12+12);
  const data=s=>s?s.slice(8,10)+"/11 "+s.slice(11,16):"—";
  const cols=estoque?["SKU","Produto","Categoria","Saldo","Mínimo","Contagem","Diferença"]:["Pedido","Entrada","Turno","Destino","Transportadora","Unidades","Expedição","Situação"];
  const linhas=lote.map(p=>estoque?[p.sku,p.produto,p.categoria,p.saldo,p.minimo,p.contado,`<span class="${p.diferenca?"alerta":""}">${p.diferenca}</span>`]:
    [p.pedido,data(p.criado),p.turno,p.destino,p.transportadora,p.unidades,data(p.enviado),`<span class="${p.pontuais?"bom":p.expedidos?"alerta":""}">${p.situacao}</span>`]);
  const total=Math.ceil(registros.length/12);
  el("conteudo").innerHTML=`<article><h2>${num(registros.length)} ${estoque?"produtos no corte":"pedidos encontrados"}</h2>
    ${linhas.length?tabela(cols,linhas):"<p>Revise os filtros ou o termo de pesquisa.</p>"}
    <div class="paginacao"><span>${total?`Página ${pagina+1} de ${total}`:""}</span><div><button id="ant" ${pagina?"":"disabled"}>Anterior</button><button id="prox" ${pagina+1>=total?"disabled":""}>Próxima</button></div></div></article>`;
  el("ant").onclick=()=>{pagina--;atualizar()};
  el("prox").onclick=()=>{pagina++;atualizar()};
  el("baixar").disabled=!registros.length;
}

function atualizar(){
  if(aba==="frota") return mostrarFrota();
  const [de,ate]=el("periodo").value.split("-").map(Number);
  registros=base.pedidos.filter(p=>{
    const dia=Number(p.dia.slice(-2));
    return dia>=de && dia<=ate && (!el("turno").value||p.turno===el("turno").value) &&
      (!el("rota").value||p.transportadora===el("rota").value);
  });
  el("baixar").disabled=false;
  if(aba==="geral") return geral();
  if(aba==="caso"){
    el("conteudo").innerHTML=`<article class="caso"><h2>Onde a tarde perde o prazo?</h2>
    <p>Na simulação de novembro, 362 dos 555 atrasos ocorreram em pedidos recebidos à tarde. O intervalo de 24 a 29 concentra a demanda adicional criada no cenário.</p>
    ${tabela(["Tarde","Expedidos","SLA","Fila (min)","Separação (min)","Doca (min)"],[["Demais dias",1384,"90,2%","103,3","20,5","61,8"],["24 a 29/11",566,"60,1%","149,3","20,1","60,0"]])}
    <h3>Hipótese operacional</h3><p>A fila antes da separação cresceu 46 minutos. O gerador adiciona essa espera de propósito. Em um CD real, seria preciso conferir escala, liberação de ondas e disponibilidade de estoque.</p>
    <h3>Teste proposto</h3><p>Durante duas semanas, a supervisão pode liberar lotes menores entre 14h e 22h e priorizar o pedido com menor prazo restante. Comparar tardes de volume semelhante e acompanhar fila, SLA, horas extras e erros de separação. A meta do piloto é reduzir a fila para 110 minutos sem elevar erros ou horas extras.</p>
    <button class="acao" id="pico">Explorar o turno da tarde no pico</button></article>`;
    el("pico").onclick=()=>{el("periodo").value="24-29";el("turno").value="Tarde";el("rota").value="";metrica="SLA";location.hash="geral"};
    return;
  }
  if(aba==="inventario") registros=base.estoque;
  listar(aba==="inventario");
}

function navegar(){
  aba=Object.hasOwn(paginas,location.hash.slice(1))?location.hash.slice(1):"frota";
  document.querySelector("h1").textContent=paginas[aba];
  document.querySelectorAll("nav a").forEach(a=>{
    if(a.hash==="#"+aba) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  const estoque=aba==="inventario";
  document.body.classList.toggle("frota",aba==="frota");
  el("filtros").hidden=aba==="frota"||estoque||aba==="caso";
  el("busca").hidden=!(estoque||aba==="pedidos");
  el("baixar").hidden=aba==="caso"||aba==="frota";
  el("termo").placeholder=estoque?"SKU, produto ou categoria":"Pedido ou cidade";
  el("termo").value="";
  el("estado").replaceChildren(new Option("Todas as situações",""));
  for(const s of estoque?["Divergência","Abaixo do mínimo"]:["No prazo","Atrasado","Pendente"]) el("estado").add(new Option(s,s));
  pagina=0;
  atualizar();
  window.scrollTo(0,0);
}
for(const id of ["turno","periodo","rota","termo","estado"]) el(id).oninput=()=>{pagina=0;atualizar()};
el("limpar").onclick=()=>{document.querySelectorAll("select").forEach(s=>s.selectedIndex=0);el("termo").value="";pagina=0;atualizar()};
el("baixar").onclick=()=>{
  if(!registros.length) return;
  const linhas=[Object.keys(registros[0]),...registros.map(Object.values)];
  const csv=linhas.map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(";")).join("\r\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\ufeff",csv],{type:"text/csv;charset=utf-8"}));
  a.download="logicontrol-"+aba+".csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
window.addEventListener("hashchange",navegar);
window.addEventListener("resize",grafico);
navegar();
