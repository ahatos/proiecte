(function(){
const SRC={parlamentari:'data/parlamentari.csv',muchii:'data/muchii.csv',comunitati:'data/comunitati.csv',algoritmi:'data/algoritmi.csv',rezumat:'data/rezumat.csv'};
const store={},calcs={},draws={},mounted=new Map();
function load(id){if(store[id])return;store[id]={status:'loading',data:[]};d3.csv(SRC[id]).then(d=>{store[id]={status:'ok',data:d,columns:d.columns};redrawAll()},e=>{store[id]={status:'error',data:[],message:String(e)};redrawAll()})}
function data(id){if(calcs[id]){const c=calcs[id];const ins=c.inputs.map(i=>data(i));if(ins.some(x=>x.status==='loading'))return{status:'loading',data:null};if(ins.some(x=>x.status!=='ok'))return{status:'error',data:null};return{status:'ok',data:c.fn(...ins.map(x=>x.data))}}if(!SRC[id])return{status:'missing',data:[]};load(id);return store[id]}
function run(name){for(const el of document.querySelectorAll('[data-draw="'+name+'"]')){const d=draws[name];if(!d)continue;try{if(typeof d==='function')d(el);else{let m=mounted.get(el);if(!m){el.replaceChildren();m={v:d.mount(el)};mounted.set(el,m)}d.update(el,m.v)}}catch(e){console.error('draw '+name+': '+e.stack)}}}
function redrawAll(){for(const n in draws)run(n)}
window.dash={data,calc:(id,o)=>calcs[id]=o,draw:(n,f)=>{if(f){draws[n]=f;setTimeout(()=>run(n),0)}else run(n)},colors:[],onData:f=>f(),params:()=>({}),setParams(){},setLink(){}};
window.addEventListener('resize',redrawAll);
})();
