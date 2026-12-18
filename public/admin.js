const $=id=>document.getElementById(id),el=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=t;return e};
let token='';
const stores={ml:'Mercado Livre',amazon:'Amazon',magalu:'Magalu',casas:'Casas Bahia',shopee:'Shopee',kabum:'KaBuM!'};
const labels={visit:'Acessos registrados',search:'Pesquisas',provider:'Chamadas à API',cache:'Consultas em cache',click:'Cliques não afiliados',affiliate_click:'Cliques de afiliados',favorite:'Favoritos salvos',error:'Erros de consulta',notification:'Alertas enviados'};
async function load(){
 $('adminStatus').textContent='Consultando estatísticas…';
 try{
  const res=await fetch('/api/admin',{headers:{Authorization:'Bearer '+token},cache:'no-store'}),data=await res.json();
  if(!res.ok)throw Error(data.error||'Falha na consulta');
  const sums={},byShop={};for(const row of data.rows||[]){const total=Number(row.total)||0;sums[row.event]=(sums[row.event]||0)+total;if(['click','affiliate_click'].includes(row.event)&&stores[row.shop])byShop[row.shop]=(byShop[row.shop]||0)+total}
  $('adminCards').replaceChildren();for(const [k,name] of Object.entries(labels)){const card=el('div','admin-stat');card.append(el('small','',name),el('strong','',data.scope==='instance'&&!data.rows?.length?'—':String(sums[k]||0)));$('adminCards').append(card)}
  $('adminShops').replaceChildren();const max=Math.max(1,...Object.values(byShop));for(const [id,name] of Object.entries(stores)){const row=el('div','admin-shop'),line=el('div','admin-bar'),bar=el('div');bar.style.width=(100*(byShop[id]||0)/max)+'%';line.append(bar);row.append(el('strong','',name),line,el('span','',String(byShop[id]||0)));$('adminShops').append(row)}
  $('adminAffiliates').textContent=data.affiliateShops?.length?'Configuração detectada: '+data.affiliateShops.join(', ')+'. As comissões dependem da atribuição no programa afiliado.':'Nenhum link de afiliado configurado. Configure MG_AFFILIATES_JSON no servidor.';
  $('adminScope').textContent=data.scope==='global'?'Dados compartilhados dos últimos 30 dias. Contagens são estimativas, não pessoas únicas, compras ou comissões.':'Banco não configurado. Contadores temporários desta função podem estar vazios e não representam todos os visitantes. Ative o Supabase para estatísticas compartilhadas.';
  $('adminData').hidden=false;$('adminLogin').hidden=true;$('adminStatus').textContent='Atualizado em '+new Date().toLocaleString('pt-BR');
 }catch(e){$('adminStatus').textContent=e.message; $('adminData').hidden=true;$('adminLogin').hidden=false;token=''}
}
$('adminLogin').addEventListener('submit',e=>{e.preventDefault();token=$('adminToken').value;$('adminToken').value='';load()});$('adminReload').addEventListener('click',()=>{if(token)load()});$('adminLogout').addEventListener('click',()=>{token='';$('adminData').hidden=true;$('adminLogin').hidden=false;$('adminStatus').textContent='Sessão encerrada.'});
