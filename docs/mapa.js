let selecionado=0, passo=4, situacao="", zoom=1;
const tinta={"Em trânsito":"#54e6cb","Atrasado":"#ff778f","Em parada":"#ffc06f"};
const ponto=([lon,lat])=>[(lon+75)*15.5+70,(6-lat)*15.5+6];
const coord=cidade=>ponto(cidade.slice(2));
const caminhao='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M2 17V5h12v12H8m-5 0H2m12-9h4l4 5v4h-2m-6 0h2M15 13h7"/><circle cx="6" cy="17" r="2.3"/><circle cx="18" cy="17" r="2.3"/></svg>';
const estadosMapa=Object.entries(malhas).map(([id,geo])=>{
  const polys=typeof geo[0][0][0]==="number"?[geo]:geo;
  const d=polys.flatMap(poly=>poly.map(ring=>"M"+ring.map(par=>ponto(par).map(v=>v.toFixed(1)).join(",")).join("L")+"Z")).join("");
  const [uf,lon,lat]=siglas[id], [x,y]=ponto([lon,lat]);
  return `<path class="uf" id="uf-${uf}" d="${d}"/><text x="${x}" y="${y}" text-anchor="middle">${uf}</text>`;
}).join("");

function mostrarFrota(){
  const visiveis=frota.map((v,i)=>i).filter(i=>!situacao||frota[i][2]===situacao);
  if(!visiveis.includes(selecionado)) selecionado=visiveis[0];
  const [placa,parceiro,status,rota,eta]=frota[selecionado];
  const atual=rota[passo], destino=rota.at(-1);
  const [cx,cy]=coord(atual);
  const w=780/zoom,h=650/zoom;
  const janela=[Math.min(780-w,Math.max(0,cx-w/2)),Math.min(650-h,Math.max(0,cy-h/2)),w,h];
  const local=c=>c[0]+" / "+c[1];
  const lista=visiveis.map(i=>{
    const [id,,estado,trecho]=frota[i];
    const pos=trecho[4];
    return `<button data-veiculo="${i}" aria-pressed="${i===selecionado}" class="veiculo" style="--tom:${tinta[estado]}">
      <span class="truck">${caminhao}</span><span><b>${id}</b><small>${local(pos)}</small></span><span class="sinal">${estado}</span></button>`;
  }).join("");
  const trilhas=visiveis.map(i=>{
    const trecho=frota[i][3], ativo=i===selecionado;
    const pontos=trecho.map(coord);
    const [x,y]=pontos.at(-1);
    return `<g class="${ativo?"ativa":"outra"}">
      <polyline points="${pontos.join(" ")}" fill="none" stroke-dasharray="5 6"/>
      <polyline points="${pontos.slice(0,(ativo?passo:4)+1).join(" ")}" fill="none"/>
      <circle cx="${x}" cy="${y}" r="4" fill="#18112f"/></g>`;
  }).join("");
  const marcadores=visiveis.filter(i=>i!==selecionado).concat(selecionado).map(i=>{
    const [id,,estado,trecho]=frota[i], ativo=i===selecionado;
    const [x,y]=coord(trecho[ativo?passo:4]);
    const cor=ativo?"#b794ff":tinta[estado];
    return `<g transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${id}" class="pin" data-id="${i}">
      <title>${id} · ${local(trecho[ativo?passo:4])}</title>
      <circle r="${ativo?25:18}" fill="${cor}" opacity=".18"/>
      <circle r="${ativo?17:13}" fill="${ativo?"#8147f1":"#141628"}" stroke="${cor}" stroke-width="2"/>
      <g color="${ativo?"white":cor}" transform="translate(-10 -10)">${caminhao}</g></g>`;
  }).join("");
  const esquerda=cx>540;
  el("conteudo").innerHTML=`<div class="central">
  <article class="mapa">
    <div class="mapHead"><span>Rotas no Brasil</span><span class="hora">01 dez 2026 &nbsp; 00h00</span></div>
    <svg class="brasil" viewBox="${janela.join(" ")}" aria-label="Mapa de rotas simuladas por estado">
      <defs><pattern id="pontos" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#211c39"/><circle cx="1" cy="1" r=".78" fill="#504779"/></pattern></defs>
      ${estadosMapa}${trilhas}${marcadores}
      <g transform="translate(${cx+(esquerda?-152:24)} ${cy-57})" class="etiqueta">
        <rect width="128" height="52" rx="9" fill="#251940" stroke="#b790ff"/>
        <text x="11" y="21" style="fill:white;font-weight:700;font-size:16px">${placa}</text>
        <text x="11" y="40" style="fill:#dccfff;font-size:13px">${atual[0].slice(0,13)} · ${atual[1]}</text>
      </g>
    </svg>
    <div class="zoom"><button id="ampliar" aria-label="Ampliar mapa">+</button><button id="reduzir" aria-label="Reduzir mapa">−</button></div>
    <div class="fonte">Malhas IBGE · Trajetos ilustrativos</div>
  </article>
  <article class="lateral"><div class="linha"><h2>Veículos (${visiveis.length})</h2>
    <select id="tipo" aria-label="Filtrar por situação"><option value="">Todos</option>${Object.keys(tinta).map(s=>`<option ${s===situacao?"selected":""}>${s}</option>`).join("")}</select></div>
    <div class="lista">${lista}</div>
  </article></div>
  <article class="detalhe"><div><b>${placa} &nbsp; · &nbsp; ${parceiro}</b><p>${local(rota[0])} até ${local(destino)}</p></div>
  <div><small>${passo===4?"Posição no corte":"Ponto do trajeto"}</small><b>${local(atual)}</b></div>
  <div><small>Chegada prevista</small><b>${eta}</b></div>
  <div class="passos"><button id="menos" aria-label="Ponto anterior" ${passo===0?"disabled":""}>−</button><button id="voltar">${passo===4?"Rota":"Voltar"} ${passo+1}/8</button><button id="mais" aria-label="Próximo ponto" ${passo===7?"disabled":""}>+</button></div></article>
  <p class="nota legendaMapa">A lista mostra a última posição simulada. Use − e + no detalhe para percorrer a rota. A frota de transferência tem dados próprios, independentes dos pedidos de expedição.</p>`;
  el("uf-"+atual[1]).classList.add("realce");
  const trocar=i=>{selecionado=i;passo=4;mostrarFrota()};
  document.querySelectorAll("[data-veiculo]").forEach(b=>b.onclick=()=>trocar(+b.dataset.veiculo));
  document.querySelectorAll(".pin").forEach(g=>{
    g.onclick=()=>trocar(+g.dataset.id);
    g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();g.onclick()}};
  });
  el("tipo").onchange=e=>{situacao=e.target.value;passo=4;mostrarFrota()};
  el("mais").onclick=()=>{passo++;mostrarFrota()};
  el("menos").onclick=()=>{passo--;mostrarFrota()};
  el("voltar").onclick=()=>trocar(selecionado);
  el("ampliar").onclick=()=>{zoom=Math.min(2,zoom+.5);mostrarFrota()};
  el("reduzir").onclick=()=>{zoom=Math.max(1,zoom-.5);mostrarFrota()};
  el("ampliar").disabled=zoom===2;
  el("reduzir").disabled=zoom===1;
}
