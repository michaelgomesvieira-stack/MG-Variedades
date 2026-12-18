import {json} from '../lib/price-search.js';
import {limit,clientKey} from '../lib/infrastructure.js';
export default {async fetch(request){
 if(request.method!=='GET')return json({error:'Método não permitido.'},405);
 const cep=(new URL(request.url).searchParams.get('cep')||'').replace(/-/g,'');
 if(!/^\d{8}$/.test(cep))return json({error:'Digite os 8 números do CEP.'},400);
 if(!await limit(process.env,'cep:'+clientKey(request,process.env),10,300))return json({error:'Limite atingido.'},429);
 try{
  const res=await fetch('https://viacep.com.br/ws/'+cep+'/json/',{signal:AbortSignal.timeout(4500)});
  const data=await res.json();if(!res.ok||data.erro||!data.localidade||!data.uf)return json({error:'CEP não encontrado.'},404);
  return json({city:data.localidade,state:data.uf,location:data.localidade+', '+(data.estado||({AC:'Acre',AL:'Alagoas',AP:'Amapá',AM:'Amazonas',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MT:'Mato Grosso',MS:'Mato Grosso do Sul',MG:'Minas Gerais',PA:'Pará',PB:'Paraíba',PR:'Paraná',PE:'Pernambuco',PI:'Piauí',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RS:'Rio Grande do Sul',RO:'Rondônia',RR:'Roraima',SC:'Santa Catarina',SP:'São Paulo',SE:'Sergipe',TO:'Tocantins'})[data.uf]||data.uf)+', Brazil'});
 }catch{return json({error:'Não foi possível consultar este CEP no momento.'},503)}
}};
