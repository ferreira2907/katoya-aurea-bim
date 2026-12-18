export const CHAPTERS = [
  { id:'terreno', label:'Terreno', start:0, end:.08, title:'Toda história começa com um lugar.', copy:'Uma nova perspectiva sobre a cidade.', scene:'tower' },
  { id:'projeto', label:'Projeto', start:.08, end:.16, title:'Primeiro, o desenho.', copy:'A planta encontra o volume. Cada decisão começa no projeto.', scene:'tower' },
  { id:'fundacoes', label:'Fundações', start:.16, end:.26, title:'O que sustenta vem primeiro.', copy:'Fundações, contenções e subsolos revelados em corte.', scene:'foundation' },
  { id:'construcao', label:'Construção', start:.26, end:.46, title:'O tempo constrói.', copy:'Do canteiro à fachada. Acompanhe a obra pela rolagem ou assista ao timelapse.', scene:'tower' },
  { id:'fachada', label:'Fachada', start:.46, end:.57, title:'Concreto, madeira e luz.', copy:'Varandas abertas, brises e vegetação fazem parte da arquitetura.', scene:'tower' },
  { id:'lobby', label:'Lobby', start:.57, end:.66, title:'A chegada muda o ritmo.', copy:'Pedra natural, madeira e luz acolhem quem chega.', scene:'lobby' },
  { id:'elevador', label:'Elevador', start:.66, end:.78, title:'A cidade fica lá embaixo.', copy:'Suba até o 18º pavimento. A vista acompanha o percurso.', scene:'cab' },
  { id:'living', label:'Living', start:.78, end:.835, title:'O tempo ganha espaço.', copy:'Um ambiente contínuo para viver, receber e permanecer.', scene:'apartment', room:'living' },
  { id:'jantar', label:'Jantar', start:.835, end:.87, title:'Mais perto do que importa.', copy:'A casa se encontra ao redor da mesa.', scene:'apartment', room:'jantar' },
  { id:'cozinha', label:'Cozinha', start:.87, end:.91, title:'O cotidiano, bem desenhado.', copy:'Materiais e proporções prolongam a mesma linguagem.', scene:'apartment', room:'cozinha' },
  { id:'suite-master', label:'Suíte master', start:.91, end:1, title:'O descanso tem endereço.', copy:'Dormitório com luz a leste, closet e banho em mármore: 59 m² no lado mais reservado do andar.', scene:'master', room:'master' },
];
export const clamp=x=>Math.max(0,Math.min(1,x));
export const range=(x,a,b)=>clamp((x-a)/(b-a));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export const mix=(a,b,t)=>a+(b-a)*t;
export const chapterAt=p=>CHAPTERS.find(s=>p<s.end)||CHAPTERS.at(-1);
export const chapterProgress=(p,c)=>range(p,c.start,c.end);
export function floorState(p,k){const t=range(p,.26,.455)*22-k;return {structure:smooth(range(t,0,1.2)),finish:smooth(range(t,.7,2.0))};}
export function sceneTransition(p){
  const boundaries=[{at:.16,from:'tower',to:'foundation'},{at:.26,from:'foundation',to:'tower'},{at:.57,from:'tower',to:'lobby'},{at:.66,from:'lobby',to:'cab'},{at:.78,from:'cab',to:'apartment'},{at:.91,from:'apartment',to:'master'}];
  for(const b of boundaries)if(p>=b.at-.009&&p<=b.at+.009)return {...b,alpha:smooth(range(p,b.at-.009,b.at+.009))};
  return null;
}
