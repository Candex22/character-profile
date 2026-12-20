// Biblioteca de personajes. Solo se muestran proyecciones autorizadas por Supabase.
(()=>{
'use strict';
const X=id=>document.getElementById(id);
cpSections.unshift(['state',1,'Estado actual']);
const empty=()=>({stars:[],links:[],recent:[],templates:[]});
let prefs=empty(),actor=null,results=[],generation=0,timer,loading=false,ready=false;
const tabs=new Map(),users=new Map();
const findX=id=>tabs.get(id),ownerX=c=>users.get(c.user_id)||'';
const report=e=>showNotification(e.message||String(e),'error');
let writes=Promise.resolve();
function persistX(){
 if(!ready||!actor||currentUser?.id!==actor)return;
 const row={user_id:actor,prefs:structuredClone(prefs)};
 writes=writes.then(async()=>{
   if(currentUser?.id!==row.user_id)return;
   const {error}=await supabaseClient.from('cp_shelves').upsert(row);
   if(error)throw error;
 }).catch(report)
}
function flat(c){
 const s=c.cp_state||{};
 return {...c,life:visibleLife(c),scene:s.scene,availability:s.availability,physical:s.physical,
 mood:s.mood,romantic:s.romantic,tagsX:Array.isArray(s.tagsX)?s.tagsX.filter(t=>Array.isArray(t)&&typeof t[0]==='string'&&/^#[0-9a-f]{6}$/i.test(t[1])):[],
 changedX:Date.parse(c.updated_at||c.created_at)||0}
}


const fieldsX=[
 ['scene','Situación',['Libre','Desaparecido','Capturado','En fuga']],
 ['availability','Disponibilidad',['En escena','Disponible','En pausa','Retirado del roleplay']],
 ['physical','Estado físico',['Sano','Herido','Enfermo','Inconsciente']],
 ['mood','Estado emocional'],['company','Compañía actual'],['goal','Objetivo inmediato'],['event','Último acontecimiento'],['romantic','Situación sentimental']];
const tabsX=new Map(),viewX=X('xview'),sortX=X('xsort'),queryX=X('xq'),filtersX=X('xfilters');
function pillX(p,t,color='#e8def6'){
 const b=cpNode('span',t,p);b.className='xpill';b.style.backgroundColor=color;
 const rgb=color.match(/[a-f\d]{2}/gi)?.map(x=>parseInt(x,16));
 if(rgb)b.style.color=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>150?'#23172f':'white';return b
}
function paintX(c){

 const p=X('xstate');p.replaceChildren();
 const grid=cpNode('div',null,p);grid.className='xgrid';
 for(const [k,t,options] of [...fieldsX,['alias','Apodo o alias']]){
 if(!editMode&&!c[k])continue;
 const l=cpNode('label',t,grid);
 if(!editMode){cpNode('span',c[k],l);continue}
 const input=cpNode('input',null,l);input.value=c[k]||'';input.id='state-'+k;
 if(options){const list=cpNode('datalist',null,l);list.id='options-'+k;options.forEach(o=>list.append(new Option(o,o)));input.setAttribute('list',list.id)}
 input.oninput=()=>{
   c[k]=input.value;

 }
 }
 if(!grid.childElementCount)cpNode('span','Sin estado registrado',grid);
 const tags=cpNode('div',null,p);
 function draw(){tags.replaceChildren();(c.tagsX||[]).forEach(([name,color],i)=>{const item=pillX(tags,name,color);if(editMode){const b=cpButton('×',item,()=>{c.tagsX.splice(i,1);draw()});b.title='Quitar '+name}})}
 draw();
 if(editMode){
 const row=cpNode('div',null,p);row.className='xrow';
 const name=cpNode('input',null,row);name.placeholder='Nueva etiqueta';name.style.flex='1';name.maxLength=40;
 const color=cpNode('input',null,row);color.type='color';color.title='Color de etiqueta';color.value='#7751a3';
 const add=()=>{if(!name.value.trim())return;const arr=c.tagsX??=[];const prev=arr.find(t=>normX(t[0])===normX(name.value.trim()));if(prev)prev[1]=color.value;else arr.push([name.value.trim(),color.value]);name.value='';draw()};
 cpButton('+ Etiqueta',row,add);name.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add()}}
 }

}
const normX=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const filterDefs=[['race','Raza'],['min','Edad mínima'],['max','Edad máxima'],['user','Usuario'],['location','Ubicación'],['status','Estado o disponibilidad'],['tag','Etiqueta']];
for(const [k,t] of filterDefs){const l=cpNode('label',t,filtersX),i=cpNode('input',null,l);i.id='filter-'+k;i.placeholder='Cualquiera';if(['min','max'].includes(k)){i.type='number';i.min=0}else{const a=cpNode('datalist',null,l);a.id='list-'+k;i.setAttribute('list',a.id)}}
function statusX(c){return [c.life,c.scene,c.availability,c.physical,c.mood,c.romantic].filter(Boolean)}
function selectX(){
 const v=viewX.value,q=normX(queryX.value.trim()),f=Object.fromEntries(filterDefs.map(([k])=>[k,normX(X('filter-'+k).value.trim())]));
 const active=!!(q||Object.values(f).some(Boolean)),global=active||!!v;
 X('folder-container').style.display=global?'none':'';
 X('folder-breadcrumb').style.display=global?'none':'';
 X('xclear').hidden=!global&&sortX.selectedIndex===0;
 const values=(c,k)=>k==='user'?[ownerX(c)]:k==='status'?statusX(c):k==='tag'?(c.tagsX||[]).map(a=>a[0]):[c[k]];
 const pool=(global?results:characters).map(c=>({...flat(c),sourceSummary:c}));
 for(const [k] of filterDefs){const list=X('list-'+k);if(list)list.replaceChildren(...[...new Set(pool.flatMap(c=>values(c,k)).filter(Boolean))].map(t=>new Option(t,t)))}
 const rows=pool.filter(c=>{
 if(!global&&(c.user_id!==viewingUserId||(c.folder_id||null)!==currentFolderId))return false;
 const ids={'Favoritos':prefs.stars,'Recientes':prefs.recent,'Accesos directos':prefs.links}[v];
 if(ids&&!ids.includes(c.id))return false;
 if(c.cp_hidden&&global)return false;
 const age=parseFloat(c.age);
 if(f.min&&!(age>=+f.min)||f.max&&!(age<=+f.max))return false;
 return filterDefs.every(([k])=>!f[k]||['min','max'].includes(k)||values(c,k).some(t=>normX(t).includes(f[k])))
 });
 const age=c=>parseFloat(c.age);
 rows.sort((a,b)=>{switch(sortX.selectedIndex){
 case 1:return a.name.localeCompare(b.name,'es');
 case 2:case 3:return isNaN(age(a))||isNaN(age(b))?Number(isNaN(age(a)))-Number(isNaN(age(b))):(age(a)-age(b))*(sortX.selectedIndex===2?1:-1);
 case 4:return (b.changedX||0)-(a.changedX||0);
 default:return v==='Recientes'?prefs.recent.indexOf(a.id)-prefs.recent.indexOf(b.id):(a.order_index||0)-(b.order_index||0)
 }});
 X('xcount').textContent=rows.length+(rows.length===1?' personaje':' personajes')+(active&&!v?' · Todas las bibliotecas':!global?' · Carpeta actual':'')+(active&&filtersX.hidden?' · Búsqueda activa':'');
 if(loading)X('xcount').textContent='Buscando…';return {rows,global,sorted:!!sortX.selectedIndex}
}
function decorateX(circle,c,global){
 if(global)cpNode('small',ownerX(c),circle).className='xmeta';
 if(c.deletedX){circle.querySelector('.circle-image').remove();cpButton('Recuperar',circle,e=>{e.stopPropagation();recover(c)}).className='xrestore';return}
 const star=prefs.stars.includes(c.id);
 const b=cpButton(star?'★':'☆',circle,e=>{e.stopPropagation();toggleX('stars',c.id)});b.className='xstar';b.title=star?'Quitar de favoritos':'Marcar favorito';
 const labels=[c.life!=='Vivo'&&c.life,c.scene,c.availability,c.physical==='Inconsciente'&&c.physical].filter(Boolean);
 if(!labels.length&&c.life)labels.push(c.life);
 for(const t of labels.slice(0,2))pillX(circle,t,t==='En escena'||t==='Vivo'?'#b9eadb':t==='Muerto'?'#553a58':'#ffe1b7');
 circle.title=[...statusX(c),c.location].filter(Boolean).join(' · ');
 for(const tag of c.tagsX||[])pillX(circle,...tag);
 if(c.user_id!==currentUser.id)cpButton(prefs.links.includes(c.id)?'Quitar acceso':'+ Acceso',circle,e=>{e.stopPropagation();toggleX('links',c.id)}).className='xrestore'
}
function toggleX(k,id){if(!ready)return report(Error('No se cargaron las preferencias. Volvé a abrir la biblioteca.'));prefs[k]=prefs[k].includes(id)?prefs[k].filter(x=>x!==id):[id,...prefs[k]];persistX();renderCharacterCircles()}
function clearX(){queryX.value='';filtersX.querySelectorAll('input').forEach(i=>i.value='');viewX.selectedIndex=sortX.selectedIndex=0;refresh()}
X('xclear').onclick=clearX;X('xf').onclick=()=>{filtersX.hidden=!filtersX.hidden;X('xf').setAttribute('aria-expanded',String(!filtersX.hidden))};
function renderTabsX(){
 for(const bar of [X('xtabs'),X('xinner')]){
 bar.replaceChildren();
 for(const [id,page] of tabsX){
 const c=findX(id);if(!c||c.deletedX)continue;
 const item=cpNode('span',null,bar);
 const button=cpButton(c.name,item,()=>{if(currentCharacterId!==id)loadCharacterDetails(id,c.user_id)});
 if(currentCharacterId===id)button.className='active';
 cpButton('×',item,()=>{if(currentCharacterId===id){closeBook();if(currentCharacterId)return}tabsX.delete(id);renderTabsX()}).title='Cerrar pestaña de '+c.name
 }
 }
}
const modalX=X('xmodal');
function panelX(title){
 X('xheading').textContent=title;X('xbody').replaceChildren();
 if(!modalX.open)modalX.showModal();return X('xbody')
}
function rowX(p,title){const r=cpNode('div',null,p);r.className='xrow';cpNode('span',title,r);return r}
function reset(){
 generation++;clearTimeout(timer);loading=false;results=[];
 if(actor!==currentUser?.id){
   tabs.clear();tabsX.clear();users.clear();prefs=empty();ready=false;actor=currentUser?.id;
   modalX.close();X('xbody').replaceChildren();renderTabsX();
 }
 X('desk').hidden=!actor;
 X('xtpl').hidden=actor!==viewingUserId;
 queryX.value='';viewX.selectedIndex=sortX.selectedIndex=0;
 filtersX.querySelectorAll('input').forEach(i=>i.value='');
}
async function library(owner){
 const who=actor;
 const catalog=supabaseClient.rpc('cp_catalog',{p_owner:owner});
 if(!ready){
   const [shelf,directory]=await Promise.all([supabaseClient.from('cp_shelves').select('prefs').eq('user_id',who).maybeSingle(), cpDirectory().catch(()=>[])]);
   if(who!==actor||currentUser?.id!==who)return {data:[]};
   directory.forEach(u=>users.set(u.account,u.username));
   if(shelf.error)report(shelf.error);
   else if(!ready){prefs={...empty(),...shelf.data?.prefs};ready=true}
 }
 return await catalog
}
function refresh(delay=0){
 const token=++generation;clearTimeout(timer);results=[];loading=false;
 const term=queryX.value.trim(), trash=viewX.value==='Papelera';
 if(!actor||(!term&&!viewX.value&&![...filtersX.querySelectorAll('input')].some(i=>i.value.trim())))return renderCharacterCircles();
 loading=true;renderCharacterCircles();
 timer=setTimeout(async()=>{
   try{
     const {data,error}=trash?await supabaseClient.from('characters').select('id,user_id,name,race,location,age,personality,cp_state,updated_at,cp_deleted_at').eq('user_id',actor).not('cp_deleted_at','is',null).order('cp_deleted_at',{ascending:false}):
        await supabaseClient.rpc('cp_catalog',{p_owner:null,p_query:term});
     if(token!==generation||actor!==currentUser?.id)return;
     if(error)throw error;
     results=trash?data.filter(c=>normX([c.name,c.cp_state?.alias,c.location].join(' ')).includes(normX(term))).map(c=>({...c,deletedX:true,image:null})):data;
   }catch(e){if(token===generation)report(e)}
   finally{if(token===generation){loading=false;renderCharacterCircles()}}
 },delay)
}
for(const el of [queryX,viewX,filtersX])el.addEventListener('input',()=>refresh(el===viewX?0:320));
sortX.onchange=renderCharacterCircles;
function remember(c){
 if(c.cp_preview||!actor)return currentPage||1;
 tabs.set(c.id,{id:c.id,user_id:c.user_id,name:c.name});
 if(!tabsX.has(c.id))tabsX.set(c.id,1);
 prefs.recent=[c.id,...prefs.recent.filter(id=>id!==c.id)].slice(0,30);
 persistX();
 if(viewX.value==='Recientes')refresh();
 return tabsX.get(c.id)
}
function paint(c){
 X('xmore').hidden=editMode||!canEdit(c);
 if(editMode&&!c.cp_state)c.cp_state={};
 const state=c.cp_state||{};
 if(Array.isArray(state.tagsX))state.tagsX=flat(c).tagsX;
 paintX(state);
 const locationField=X('character-location');
 if(!c.cp_blocked?.includes('personal')&&(editMode||c.location)){
   const label=cpNode('label','Ubicación actual',X('xstate').querySelector('.xgrid'));
   if(editMode){
     const entry=cpNode('input',null,label);entry.value=c.location||'';
     entry.oninput=()=>{locationField.textContent=entry.value};
     label.title='Comparte los permisos de Información personal';
   }else cpNode('span',c.location,label);
 }
 locationField.closest('.info-item').hidden=!c.cp_blocked?.includes('state');
 renderTabsX();
}
function select(){
 if(!currentUser||actor!==currentUser.id){reset();return {rows:[]}}
 return selectX()
}
function forget(id){tabsX.delete(id);tabs.delete(id);renderTabsX()}
async function recover(c){
 if(c.user_id!==currentUser?.id)return;
 const {error}=await supabaseClient.from('characters').update({cp_deleted_at:null}).eq('id',c.id).eq('user_id',actor).eq('cp_deleted_at',c.cp_deleted_at).select('id').single();
 if(error)return report(error);
 await loadCharacters();showNotification('Ficha recuperada en tu biblioteca')
}
function copy(c,template){
 const a=structuredClone(c);
 for(const k of ['id','user_id','created_at','updated_at','folder_id','order_index','cp_visibility','cp_deleted_at','family_bonds','relations','cp_hidden','cp_blocked','cp_marked','cp_preview'])delete a[k];
 if(template){
   for(const k of ['name','image','gallery','story','cp_state','location','birthday','age'])delete a[k];
   delete a.personality.cp_life;
 }
 return a
}
let busy=false;
async function instantiate(source,title){
 if(busy||!actor||currentUser?.id!==actor||viewingUserId!==actor)return;
 const name=prompt('Nombre del personaje',title)?.trim();if(!name)return;
 busy=true;
 try{
   const row={...structuredClone(source),user_id:actor,name,folder_id:currentFolderId,order_index:characters.length,family_bonds:[],cp_visibility:{all:{mode:'private',users:[]}}};
   const {data,error}=await supabaseClient.from('characters').insert([row]).select().single();
   if(error)throw error;
   if(currentUser?.id!==row.user_id||viewingUserId!==row.user_id)return;
   modalX.close();characters.push(data);clearX();renderFolders();openBook(data.id,data)
 }catch(e){report(e)}finally{busy=false}
}
X('xmore').onclick=async()=>{
 const c=openedCharacter;if(!canEdit(c)||editMode)return;
 const p=panelX(c.name);
 cpButton('Duplicar',rowX(p,'Copia privada sin vínculos'),()=>instantiate(copy(c,false),'Copia de '+c.name));
 cpButton('Crear plantilla',rowX(p,'Guardar rasgos y habilidades sin identidad, historia, estado ni vínculos'),()=>{
   const name=prompt('Nombre de la plantilla')?.trim();if(!name)return;
   if(!ready)return report(Error('No se pudieron cargar las preferencias'));
   prefs.templates.push({name,data:copy(c,true)});persistX();modalX.close();showNotification('Plantilla creada')
 });
 const note=cpNode('p','Cargando versiones…',p);
 const {data,error}=await supabaseClient.from('cp_versions').select('title,slot,saved_at').eq('character_id',c.id).eq('user_id',actor).order('saved_at',{ascending:false});
 if(!note.isConnected||c!==openedCharacter)return;
 if(error){note.textContent=error.message;return}
 note.textContent=data.length?'Últimas 10 versiones de texto, rasgos, habilidades y estado. Se conservan los vínculos, la galería, el retrato y los permisos actuales.':'Sin versiones anteriores. El historial empieza con tu próxima edición.';
 for(const v of data){
   const row=rowX(p,v.title+' · '+new Date(v.saved_at).toLocaleString('es-AR'));
   cpButton('Revisar',row,async()=>{
     const {data:entry,error}=await supabaseClient.from('cp_versions').select('snapshot').eq('character_id',c.id).eq('slot',v.slot).eq('saved_at',v.saved_at).single();
     if(error)return report(error);
     if(c!==openedCharacter||!canEdit(c)||!modalX.open)return;
     const old=entry.snapshot;
     if(!confirm('¿Abrir esta versión como borrador? Podés revisarla y elegir Guardar o descartarla.'))return;
     modalX.close();
     const fields=Object.keys(old).filter(k=>Object.hasOwn(c,k)&&!['id','user_id','folder_id','order_index','cp_deleted_at','cp_visibility','family_bonds','relations','image','gallery','created_at','updated_at'].includes(k));
     const restored=normalizeCharacter({...c,...Object.fromEntries(fields.map(k=>[k,old[k]]))});
     fillCharacterData(restored);setEditMode(true,restored);
   })
 }
};
X('xtpl').onclick=()=>{
 const p=panelX('Plantillas');
 if(!prefs.templates.length)cpNode('p','En una ficha propia abrí Opciones y elegí Crear plantilla.',p);
 prefs.templates.forEach((t,i)=>{
   const row=rowX(p,t.name);cpButton('Usar',row,()=>instantiate(t.data,''));
   cpButton('Quitar',row,()=>{if(confirm('¿Quitar esta plantilla?')){prefs.templates.splice(i,1);persistX();X('xtpl').click()}})
 })
};
window.organizer={reset,library,select,paint,decorate:decorateX,remember,forget,removed:refresh,clear:clearX,
 tabs:renderTabsX,page:n=>{if(currentCharacterId&&tabsX.has(currentCharacterId))tabsX.set(currentCharacterId,n)},
 saved:c=>{if(tabs.has(c.id))tabs.get(c.id).name=c.name;refresh()}};
})();
