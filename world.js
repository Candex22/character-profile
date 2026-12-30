// Atlas geográfico. Las fichas de personajes mantienen su propio editor.
;(()=>{
'use strict'
const $=id=>document.getElementById(id),root=$('world'),modal=$('world-form'),nav=$('world-nav')
const types=['Mapa mundial','Plano de existencia','Dimensión','Continente','Imperio','Reino','País','Territorio','Región','Provincia','Isla','Ciudad','Pueblo','Aldea','Castillo','Residencia','Bosque','Montaña','Mar','Océano','Río','Lago','Desierto','Ruinas','Lugar secreto','Santuario','Otro']
const raceNav=$('race-nav')
let raceMode=false,races=[],staff=false,admin=false,barWatch=null
const civNav=$('civ-nav')
let civ=false
const polities=['Reino','Imperio','País','Nación','República','Principado','Ducado','Ciudad-estado','Confederación','Tribu','Clan','Civilización','Cultura','Facción']
const sections={
 'Identidad':['Nombre oficial','Gentilicio','Capital','Lema','Símbolos y colores','Fundación'],
 'Gobierno y sociedad':['Forma de gobierno','Casa gobernante','Sucesión','Instituciones','Leyes','Clases sociales'],
 'Cultura y creencias':['Idiomas','Religión','Costumbres','Valores y tabúes','Educación','Magia y maná'],
 'Economía y defensa':['Moneda','Comercio','Tecnología','Fuerzas militares'],
 'Relaciones exteriores':['Alianzas','Rivalidades','Tratados','Conflictos']
}
const shared=['Descripción','Población','Especies','Recursos','Organizaciones','Historia','Acontecimientos','Festividades','Tramas en curso']
const expanded=['Descripción','Historia','Leyes','Costumbres','Magia y maná','Conflictos','Valores y tabúes','Fuerzas militares','Sucesión','Religión','Tramas en curso','Acontecimientos']
const fields=['Descripción','Clima','Población','Especies','Recursos','Organizaciones','Acceso','Historia','Acontecimientos','Festividades','Tramas en curso']
const roles=['Habitante','Gobernante actual','Gobernante anterior','Nació aquí','Visitante','Guardián']
const access={public:'Público',og:'OGuser y superiores',mod:'Moderador y Admin',admin:'Admin',private:'Privado'}
const el=(p,t,v,cls)=>{let e=document.createElement(t);if(v!=null)e.textContent=v;if(cls)e.className=cls;p.append(e);return e}
const btn=(p,t,f,cls)=>{let e=el(p,'button',t,cls);e.type='button';e.onclick=f;return e}
function select(p,label,data,v,change){
 let s=el(p,'select');s.setAttribute('aria-label',label)
 for(let [k,n] of data)s.add(new Option(n,k))
 s.value=v;s.onchange=()=>change(s.value);return s
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const fail=e=>e?.message||String(e)
const detailed=p=>Object.values(sections).flat().some(k=>p.details[k])
const isCiv=p=>p.details.civilization===true||polities.some(k=>norm(k)===norm(p.kind.trim().replace(/[- ]/g,'-')))
let actor=null,places=[],people=[],ticket=0,term='',filter='',scope='',active=null,busy=false,dirty=false,urls=[]
const mine=p=>actor===p.owner_id,place=id=>places.find(p=>p.id===id&&!p.archived),person=id=>people.find(p=>p.id===id)
const children=id=>places.filter(p=>!p.archived&&p.parent_id===id)
const bucket=()=>supabaseClient.storage.from('world-images')
function chain(p){
 const list=[]
 while(p&&!list.includes(p)){list.unshift(p);p=place(p.parent_id)}
 return list
}
const trail=p=>chain(p).map(x=>x.name).join(' › ')
function clearURLs(){urls.forEach(x=>URL.revokeObjectURL(x));urls=[]}
function leave(){
 barWatch?.disconnect();raceNav.removeAttribute('aria-current');races=[];staff=admin=raceMode=false
 observer?.disconnect();studio=false;mapId=null;camera=null
 ++ticket;root.hidden=true;root.replaceChildren();nav.removeAttribute('aria-current');civNav.removeAttribute('aria-current');actor=null;places=[];people=[];clearURLs()
 if(modal.open)modal.close()
}
for(const k of ['home-btn','home-brand','my-library-btn','logout-btn'])$(k).addEventListener('click',leave,true)
new MutationObserver(()=>{if(!root.hidden&&(!currentUser||actor!==currentUser.id||!$('shelves').hidden||!home.hidden))leave()}).observe(root.parentElement,{subtree:true,attributes:true,attributeFilter:['hidden']})
nav.onclick=$('world-enter').onclick=()=>start(false)
civNav.onclick=$('civ-enter').onclick=()=>start(true)
raceNav.onclick=$('race-enter').onclick=()=>start('races')
function mode(value){
 raceMode=value==='races'
 raceNav.removeAttribute('aria-current')
 studio=!value
 civ=value===true
 root.classList.toggle('civilizations',civ)
 root.setAttribute('aria-label',civ?'Civilizaciones':'Atlas del mundo')
 ;(civ?nav:civNav).removeAttribute('aria-current')
 ;(civ?civNav:nav).setAttribute('aria-current','page')
 if(raceMode){nav.removeAttribute('aria-current');raceNav.setAttribute('aria-current','page');root.setAttribute('aria-label','Razas')}
 term=filter=scope=''
}
function start(value){
 if(!currentUser)return
 goHome();actor=currentUser.id;home.hidden=true;root.hidden=false;mode(value);homeBtn.removeAttribute('aria-current')
 term=filter=scope='';active=null;reload()
}
async function reload(){
 observer?.disconnect()
 const n=++ticket
 root.replaceChildren();el(root,'p',raceMode?'Cargando razas…':civ?'Cargando civilizaciones…':'Cargando el atlas…','wstatus')
 try{
 const [a,b,c,d]=await Promise.all([supabaseClient.rpc('world_directory'),cpRead('links'),supabaseClient.rpc('world_role'),supabaseClient.from('world_races').select('*').order('name')])
 if(n!==ticket||actor!==currentUser?.id)return
 if(a.error||b.error||c.error||d.error)throw a.error||b.error||c.error||d.error
 admin=c.data==='Admin';staff=admin||c.data==='Moderador';races=d.data||[]
 places=a.data||[];people=b.data||[]
 paint()
 }catch(e){if(n===ticket){root.replaceChildren();el(root,'p',fail(e),'wstatus');btn(root,'Reintentar',reload)}}
}
async function picture(img,path){
 if(!path)return
 if(path.startsWith('blob:')){img.src=path;return}
 try{
 let {data,error}=await bucket().createSignedUrl(path,900)
 if(error)throw error
 if(img.isConnected)img.src=data.signedUrl
 }catch{img.alt='Imagen no disponible'}
}
function open(id=null){studio=false;active=id;paint();window.scrollTo(0,0)}
function switchTo(value,id=null){mode(value);open(id)}
// Cartografía interactiva. Todas las posiciones se expresan como porcentajes de la imagen.
let camera=null,studio=false, mapId=null, observer=null
function showMap(id){
 studio=true;mapId=id;active=null;paint();window.scrollTo(0,0)
}
function cartography(){
 const maps=places.filter(a=>a.map_path&&!a.archived)
 const p=maps.find(a=>a.id===mapId)||maps.find(a=>!a.parent_id)||maps[0]
 mapId=p?.id

 const box=el(root,'div',null,'cart'),head=el(box,'div',null,'ctop')
 if(!p)el(head,'strong','Atlas')
 else {
 box.classList.add('immersive')
 const header=document.querySelector('.library-bar')
 const offset=()=>box.style.top=header.getBoundingClientRect().height+'px'
 barWatch=new ResizeObserver(offset);barWatch.observe(header);offset()
 }

 if(p)select(head,'Mapa actual',maps.map(a=>[a.id,trail(a)]),p.id,showMap)
 btn(head,'Lugares',()=>open())
 if(p)btn(head,'Ver ficha',()=>open(p.id))
 if(staff)btn(head,'＋ Nuevo mapa',()=>edit(null,null,false,{upload:true}),'addmap')
 
 const layout=el(box,'div',null,'clayout')
 const stage=el(layout,'div',null,'cstage'),side=el(layout,'aside',null,'cside')
 if(!p){
 stage.classList.add('blankmap')
 const intro=el(stage,'div',null,'cintro')
 el(intro,'div',null,'crose')
 if(!staff){el(intro,'h2','Sin mapas visibles');el(side,'h3','Lugares del Atlas');btn(side,'Explorar lugares',()=>open());return}
 el(intro,'h2','Tu primer mapa')
 el(intro,'p','Subí una imagen para marcar lugares, dibujar rutas y delimitar regiones.')
 btn(intro,'Subir mapa',()=>edit(null,null,false,{upload:true}),'addmap')
 el(intro,'small','JPG, PNG o WebP · Hasta 15 MB')
 el(side,'h3','Lugares del Atlas')
 btn(side,'＋ Nuevo lugar',()=>edit())
 const own=places.filter(a=>!a.archived)
 if(own.length){
 el(side,'p','También podés agregar un mapa a una ficha existente.')
 for(const a of own)btn(side,a.name,()=>edit(a,null,false,{upload:true}),'centry')
 }else el(side,'p','Cada reino, ciudad o edificio puede tener su propio mapa. Podés empezar por un lugar y sumar su imagen después.')
 return
 }
 const inside=children(p.id)
 const world=el(stage,'div',null,'cworld'),img=el(world,'img')
 img.draggable=false;img.alt=p.name
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');world.append(svg)
 const overlay=el(world,'div',null,'coverlays')
 const zooms=el(stage,'div',null,'czoom'),hint=el(stage,'div',null,'chint')
 hint.setAttribute('role','status')
 const tools=el(stage,'div',null,'ctools'),panel=el(side,'div',null,'cpanel')
 const kinds=['Lugar','Rótulo','Ruta','Región'],hidden=new Set()
 let data=Array.isArray(p.details.drawings)?p.details.drawings.filter(a=>a&&kinds.slice(1).includes(a.kind)&&Array.isArray(a.points)&&a.points.length&&a.points.every(v=>Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=100))):[]
 let w=0,h=0,x=0,y=0,z=1,drag=null,tool='Explorar',points=[],target=null,color='#ffcf75',label='',selected=null
 function position(){
 const W=stage.clientWidth,H=stage.clientHeight
 x=Math.min(W-w*z*.1,Math.max(w*z*-.9,x));y=Math.min(H-h*z*.1,Math.max(h*z*-.9,y))
 Object.assign(world.style,{width:w*z+'px',height:h*z+'px',transform:'translate('+x+'px,'+y+'px)'})
 reset.textContent=Math.round(z*100)+' %'
 if(w&&h)camera={id:p.id,path:p.map_path,z,u:(W/2-x)/(w*z),v:(H/2-y)/(h*z),wide:box.classList.contains('cwide')}
 }
 function fit(center=false){
 if(!img.naturalWidth)return
 const saved=!center&&camera?.id===p.id&&camera.path===p.map_path?camera:null
 const ratio=Math.min(stage.clientWidth/img.naturalWidth,stage.clientHeight/img.naturalHeight)
 w=img.naturalWidth*ratio;h=img.naturalHeight*ratio
 z=saved?.z||(center?1:Math.min(2.5,Math.max(stage.clientWidth/w,stage.clientHeight/h)));x=stage.clientWidth/2-w*z*(saved?.u??.5);y=stage.clientHeight/2-h*z*(saved?.v??.5);position()
 }
 function zoom(f,a=stage.clientWidth/2,b=stage.clientHeight/2){
 const old=z;z=Math.min(15,Math.max(.5,z*f))
 x=a-(a-x)*z/old;y=b-(b-y)*z/old;position()
 }
 btn(zooms,'＋',()=>zoom(1.35)).title='Acercar'
 const reset=btn(zooms,'100 %',()=>fit(true));reset.title='Encuadrar mapa'
 btn(zooms,'−',()=>zoom(1/1.35)).title='Alejar'
 const drawer=el(layout,'aside',null,'cdrawer')
 drawer.setAttribute('aria-label','Información del lugar')
 const toggle=btn(box,'☰',()=>pane(box.dataset.pane?'':tool==='Explorar'&&drawer.childElementCount?'detail':'index'),'ctab')
 toggle.setAttribute('aria-label','Mostrar u ocultar panel lateral')
 function pane(key){
 box.dataset.pane=key
 drawer.hidden=key!=='detail'
 side.hidden=key!=='index'
 toggle.textContent=key?'‹':'☰'
 toggle.setAttribute('aria-expanded',String(!!key))
 }
 function dismiss(){
 pane('')
 overlay.querySelector('.chosen')?.classList.remove('chosen')
 }
 box.onkeydown=e=>{if(e.key==='Escape')dismiss()}
 stage.oncontextmenu=e=>{
 if(!staff||tool!=='Explorar'||!w||e.target.closest('button,input'))return
 const r=world.getBoundingClientRect()
 const point=[(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height]
 if(point.some(n=>n<0||n>100))return
 e.preventDefault();edit(null,p,false,{point:point.map(n=>+n.toFixed(3))})
 }
 img.onload=()=>fit();img.onerror=()=>hint.textContent='No se pudo abrir la imagen.'
 observer=new ResizeObserver(()=>fit());observer.observe(stage)
 picture(img,p.map_path).then(()=>{if(!img.src)img.onerror()})
 stage.onwheel=e=>{
 if(!w||e.target.closest('button'))return
 e.preventDefault()
 const r=stage.getBoundingClientRect();zoom(e.deltaY>0?.85:1/.85,e.clientX-r.left,e.clientY-r.top)
 }
 stage.onpointerdown=e=>{
 if(!w||e.button!==0||drag||e.target.closest('button,.ctools,.czoom'))return
 drag={id:e.pointerId,a:e.clientX,b:e.clientY,x,y}
 stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const dx=e.clientX-drag.a,dy=e.clientY-drag.b
 if(Math.hypot(dx,dy)>4)drag.moved=true
 if(drag.moved){x=drag.x+dx;y=drag.y+dy;position()}
 }
 stage.onpointercancel=stage.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null}
 stage.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return
 const moved=drag.moved;drag=null
 if(moved||tool==='Explorar'||busy)return
 const r=world.getBoundingClientRect()
 const pt=[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(a=>+(100*a).toFixed(3))
 if(pt.some(a=>a<0||a>100))return
 if(tool==='Lugar'&&!target){edit(null,p,false,{point:pt});return}
 if(tool==='Lugar'||tool==='Rótulo')points=[pt];else points.push(pt)
 render();state()
 }
 function marker(pt,name,fn,cls){
 const b=btn(overlay,name,fn,cls)
 b.style.left=pt[0]+'%';b.style.top=pt[1]+'%';b.title=name
 if(cls==='cplace'){b.setAttribute('aria-label',name);b.replaceChildren();el(b,'span',name)}
 if(pt[0]>75)b.classList.add('cright')
 if(pt[0]<25)b.classList.add('cleft')
 return b
 }
 function draw(a,draft=false){
 const pts=a.points
 if(!pts.length)return
 const ink=/^#[0-9a-f]{6}$/i.test(a.color)?a.color:'#ffcf75'
 if(a.kind==='Ruta'||a.kind==='Región'){
 const path=document.createElementNS(svg.namespaceURI,a.kind==='Ruta'?'polyline':'polygon')
 for(const [key,val] of Object.entries({points:pts.map(t=>t.join(',')).join(' '),stroke:ink,'stroke-width':3,'vector-effect':'non-scaling-stroke',fill:a.kind==='Ruta'?'none':ink,'fill-opacity':.26,'stroke-linejoin':'round','stroke-dasharray':a.kind==='Ruta'?'8 5':'none'}))path.setAttribute(key,val)
 svg.append(path)
 }
 if(draft)for(const v of pts){const d=el(overlay,'i');d.style.cssText='left:'+v[0]+'%;top:'+v[1]+'%;background:'+ink}
 const b=marker(pts[0],a.name||a.kind,()=>inspect(a),'clabel')
 b.style.color=ink
 }
 function render(){
 overlay.replaceChildren();svg.replaceChildren()
 if(!hidden.has('Lugar'))for(const a of inside)if(a.x!=null&&a!==target)marker([a.x,a.y],a.name,()=>inspect(a),'cplace').dataset.place=a.id
 for(const a of data)if(!hidden.has(a.kind)&&a!==selected)draw(a)
 if(tool!=='Explorar')draw({kind:tool,points,name:target?.name||label,color},true)
 world.classList.toggle('drawing',tool!=='Explorar')
 }
 function inspect(a){
 if(tool!=='Explorar')return
 dismiss()
 panel.replaceChildren()
 if(!inside.includes(a)){
 pane('index')
 el(panel,'small',a.kind);el(panel,'h3',a.name)
 if(staff){
 btn(panel,'Editar',()=>choose(a.kind,null,a))
 btn(panel,'Quitar',()=>{if(confirm('¿Quitar este elemento del mapa?'))persist(p,{details:{...p.details,drawings:data.filter(d=>d!==a)}})})
 }
 btn(panel,'Cerrar',dismiss);side.scrollTop=0;return
 }
 drawer.replaceChildren()
 const banner=el(drawer,'div',null,'dbanner')
 const path=a.images[0]||a.map_path||p.map_path
 const pic=el(banner,'img');pic.alt=''
 if(path===p.map_path){pic.src=img.src;pic.style.objectPosition=(a.x??50)+'% '+(a.y??50)+'%'}
 else picture(pic,path)
 btn(banner,'×',dismiss,'dclose').setAttribute('aria-label','Cerrar desglose')
 const sheet=el(drawer,'div',null,'dsheet')
 el(sheet,'small',a.kind+'  ·  '+p.name)
 el(sheet,'h2',a.name)
 const row=el(sheet,'div',null,'wrow')
 btn(row,'Ver ficha',()=>open(a.id))
 if(a.map_path)btn(row,'Abrir mapa',()=>showMap(a.id))
 if(isCiv(a))btn(row,'Civilización',()=>switchTo(true,a.id))
 if(staff){
 btn(row,'Editar',()=>edit(a,null,false,{returnMap:p.id}))
 btn(row,a.x==null?'Ubicar':'Mover',()=>choose('Lugar',a))
 }
 if(a.details['Descripción'])el(sheet,'p',a.details['Descripción'])
 const facts=el(sheet,'div',null,'dfacts')
 for(const k of ['Capital','Forma de gobierno','Casa gobernante',...fields.slice(1),...Object.values(sections).flat().filter(k=>!['Capital','Forma de gobierno','Casa gobernante'].includes(k))]){
 if(!a.details[k])continue
 const tile=el(facts,'article')
 if(String(a.details[k]).length>45)tile.className='wfull'
 el(tile,'strong',k);el(tile,'div',a.details[k])
 }
 characters(a,sheet)
 const sub=children(a.id)
 if(sub.length){
 el(sheet,'h3','Lugares internos')
 const links=el(sheet,'div',null,'wrow')
 for(const child of sub)btn(links,child.name,()=>child.map_path?showMap(child.id):open(child.id))
 }
 if(a.images.length){
 const photos=el(sheet,'div',null,'wrow wphotos')
 for(const path of a.images){let b=btn(photos,'',()=>light(path,a.name)),photo=el(b,'img');photo.alt='Ampliar imagen de '+a.name;picture(photo,path)}
 }
 if(!facts.children.length&&!a.details['Descripción']&&!a.people.length&&!sub.length)el(sheet,'p','Todavía no hay detalles registrados.')
 pane('detail');drawer.scrollTop=0
 const pin=[...overlay.querySelectorAll('.cplace')].find(b=>b.dataset.place===a.id)
 if(pin){
 pin.classList.add('chosen')
 const mobile=matchMedia('(max-width:760px)').matches
 const left=mobile?0:drawer.offsetWidth
 const bottom=mobile?drawer.offsetHeight:0
 const px=x+w*z*a.x/100,py=y+h*z*a.y/100
 if(px<left+90||px>stage.clientWidth-42)x+=(stage.clientWidth+left)/2-px
 if(py<138||py>stage.clientHeight-bottom-90)y+=(stage.clientHeight-bottom)/2-py
 position()
 }
 }
 async function persist(record,patch){
 if(busy||!staff)return
 busy=true;box.inert=true
 try{
 await update(record,patch)
 if(box.isConnected)await reload()
 }catch(err){hint.textContent=fail(err)}finally{busy=false;box.inert=false}
 }
 const buttons=new Map()
 let save,back
 function state(){
 hint.textContent=tool==='Explorar'?'':tool==='Lugar'?(target?'Elegí la nueva posición y guardá':'Tocá el mapa para crear un lugar'):tool==='Rótulo'?'Tocá donde va el rótulo':'Tocá el mapa para sumar puntos · '+points.length+' trazados'
 if(save)save.disabled=points.length<(tool==='Región'?3:tool==='Ruta'?2:1)||(!target&&!label.trim())
 if(back)back.disabled=!points.length
 }
 function choose(next,loc=null,item=null){
 dismiss();if(next!=='Explorar')pane('index')
 tool=next;target=loc;selected=item;points=item?structuredClone(item.points):[]
 color=item?.color||'#ffcf75';label=item?.name||'';save=back=null
 panel.replaceChildren()
 for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===tool))
 if(tool!=='Explorar'){
 el(panel,'h3',target?.name||tool)
 if(tool!=='Lugar'){
 const input=el(panel,'input');input.value=label;input.placeholder='Nombre';input.maxLength=100;input.setAttribute('aria-label','Nombre del elemento')
 input.oninput=()=>{label=input.value;render();state()}
 const ink=el(panel,'input');ink.type='color';ink.value=color;ink.setAttribute('aria-label','Color')
 ink.oninput=()=>{color=ink.value;render()}
 el(panel,'small','Visible para quienes tengan acceso a este mapa.')
 }else if(!target)el(panel,'p','Tocá un punto para crear una ficha. Para mover un lugar existente, elegilo en la lista.')
 if(tool!=='Lugar'||target){
 back=btn(panel,'Deshacer punto',()=>{points.pop();render();state()})
 save=btn(panel,'Guardar',()=>{
 if(target)return persist(target,{x:points[0][0],y:points[0][1]})
 const a={kind:tool,name:label.trim(),color,points}
 persist(p,{details:{...p.details,drawings:selected?data.map(d=>d===selected?a:d):[...data,a]}})
 },'addmap')
 }
 btn(panel,'Cancelar',()=>choose('Explorar'))
 }
 side.scrollTop=0;render();state()
 }
 for(const key of ['Explorar',...(staff?kinds:[])]){
 const b=btn(tools,key,()=>{if(!points.length||confirm('¿Descartar el trazado actual?'))choose(key)});buttons.set(key,b)
 }
 btn(side,'Cerrar panel',dismiss)
 el(side,'h3','Capas')
 const layers=el(side,'div',null,'clayers')
 for(const k of kinds){
 const b=btn(layers,k,()=>{if(hidden.has(k))hidden.delete(k);else hidden.add(k);b.setAttribute('aria-pressed',String(!hidden.has(k)));render()})
 b.setAttribute('aria-pressed','true')
 }
 el(side,'h3','En este mapa')
 const search=el(head,'input');search.type='search';search.placeholder='Buscar en el mapa';search.setAttribute('aria-label',search.placeholder)
 const list=el(side,'div',null,'clist')
 function refresh(){
 list.replaceChildren()
 for(const a of [...inside,...data]){
 if(!norm(a.name).includes(norm(search.value)))continue
 const loc=inside.includes(a),pt=loc?(a.x==null?null:[a.x,a.y]):a.points[0]
 const b=btn(list,a.name,()=>{
 if(tool!=='Explorar'&&points.length&&!confirm('¿Descartar el trazado actual?'))return
 choose('Explorar')
 if(pt){x=stage.clientWidth/2-w*z*pt[0]/100;y=stage.clientHeight/2-h*z*pt[1]/100;position()}
 inspect(a)
 },'centry')
 el(b,'small',a.kind+(pt?'':' · Sin ubicar'))
 }
 if(!list.children.length)el(list,'p',search.value?'Sin resultados.':!staff?'Sin marcadores visibles.':'Elegí Lugar y tocá el mapa para colocar el primer marcador.')
 }
 search.onfocus=()=>pane('index')
 search.onclick=()=>pane('index')
 search.oninput=()=>{pane('index');refresh()}
 search.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()}
 btn(head,'Capas',()=>pane(box.dataset.pane==='index'?'':'index'),'cindex')
 refresh();choose('Explorar')
}
function visibilityField(grid,old){
 const wrap=el(grid,'div',null,'wfull rvis')
 const label=el(wrap,'label'),check=el(label,'input')
 check.type='checkbox';check.checked=['public','og'].includes(old?.visibility||'public')
 el(label,'span','Visible para lectores')
 const audience=el(wrap,'label','Quién puede ver la ficha')
 const options=select(audience,'Visibilidad',[],'',()=>{})
 function render(){
 options.replaceChildren()
 for(const [key,name] of Object.entries(access)){
 if(['public','og'].includes(key)!==check.checked)continue
 if(!admin&&(key==='admin'||key==='private'&&old&&!mine(old)))continue
 options.add(new Option(key==='public'?'Todos los usuarios':name,key))
 }
 if([...options.options].some(o=>o.value===old?.visibility))options.value=old.visibility
 }
 check.onchange=render;render()
 return options
}
const raceGroups={
 'Identidad':['Otros nombres','Clasificación','Origen','Descripción'],
 'Biología':['Aspecto','Esperanza de vida','Madurez','Alimentación','Reproducción','Variantes y mestizaje'],
 'Herencia y habilidades':['Genética y herencia','Tipos de maná','Afinidades elementales','Habilidades innatas','Resistencias','Debilidades'],
 'Sociedad':['Hábitat','Idiomas','Costumbres','Historia']
}
function raceView(){
 const a=races.find(r=>r.id===active&&!r.archived)
 const hero=el(root,'div',null,'whero'),trail=el(hero,'div',null,'wrow wcrumb')
 btn(trail,'Inicio',()=>homeBtn.click())
 if(a)btn(trail,'Razas',()=>open())
 el(hero,'h1',a?.name||'Razas')
 el(hero,'p',a?[a.details['Clasificación'],access[a.visibility]].filter(Boolean).join(' · '):'Explorá los pueblos del mundo, su biología, su herencia y sus afinidades.')
 const actions=el(hero,'div',null,'wrow')
 if(staff){
 btn(actions,a?'Editar raza':'＋ Nueva raza',()=>raceEdit(a),'wprimary')
 if(a)btn(actions,'Archivar',()=>raceArchive(a))
 }
 if(a){
 for(const [title,labels] of Object.entries(raceGroups)){
 const filled=labels.filter(k=>a.details[k])
 if(!filled.length)continue
 el(root,'h2',title)
 const grid=el(root,'div',null,'wgrid')
 for(const k of filled){
 const tile=el(grid,'article',null,a.details[k].length>100||['Descripción','Historia'].includes(k)?'wfull':'')
 el(tile,'strong',k);el(tile,'p',a.details[k])
 }
 }
 const names=[a.name,...(a.details['Otros nombres']||'').split(/[,;\n]/)].map(s=>norm(s.trim())).filter(Boolean)
 const linked=places.filter(p=>!p.archived&&String(p.details.Especies||'').split(/[,;\n]/).some(s=>names.includes(norm(s.trim()))))
 if(linked.length){
 el(root,'h2','En el Atlas')
 const links=el(root,'div',null,'wrow')
 for(const p of linked)btn(links,p.name,()=>switchTo(false,p.id))
 }
 if(!Object.keys(a.details).length)el(root,'p','Todavía no se agregaron detalles.','wstatus')
 return
 }
 const bar=el(root,'div',null,'wrow wbar'),q=el(bar,'input')
 q.type='search';q.placeholder='Buscar por nombre, origen o habilidad';q.setAttribute('aria-label','Buscar razas');q.value=term
 if(staff)select(bar,'Estado de la raza',[['','Activas'],['bin','Archivadas']],scope,v=>{scope=v;draw()})
 const area=el(root,'div')
 function draw(){
 area.replaceChildren()
 const rows=races.filter(r=>r.archived===(scope==='bin')&&norm([r.name,...Object.values(r.details)].join(' ')).includes(norm(term)))
 if(!rows.length){
 const empty=el(area,'div',null,'wempty')
 el(empty,'h2',term?'Sin coincidencias':scope==='bin'?'No hay razas archivadas':staff?'Creá la primera raza':'No hay razas visibles')
 return
 }
 const grid=el(area,'div',null,'wcards')
 for(const r of rows){
 const card=btn(grid,'',()=>r.archived?raceArchive(r):open(r.id),'wcard')
 el(el(card,'div',null,'wcover'),'span','✧')
 const body=el(card,'div',null,'wpad')
 el(body,'small',r.archived?'Restaurar':r.details['Clasificación']||'Raza')
 el(body,'strong',r.name);el(body,'span',r.details['Tipos de maná']||r.details.Origen||'Ver ficha →')
 }
 }
 q.oninput=()=>{term=q.value;draw()};draw()
}
async function raceWrite(old,patch){
 if(!staff||busy||actor!==currentUser?.id)return
 const user=actor;busy=true
 try{
 const table=supabaseClient.from('world_races')
 const query=old?table.update(patch).eq('id',old.id).eq('revision',old.revision):table.insert(patch)
 const {data,error}=await query.select('id').maybeSingle()
 if(error)throw error
 if(!data)throw Error('La ficha cambió o ya no tenés permiso. Volvé a abrir Razas.')
 if(actor!==user||!raceMode)return
 dirty=false;if(modal.open)modal.close()
 active=patch.archived?null:data.id;scope=term='';await reload();window.scrollTo(0,0)
 }finally{busy=false}
}
async function raceArchive(a){
 if(!staff||!confirm((a.archived?'¿Restaurar ':'¿Archivar ')+a.name+'?'))return
 try{await raceWrite(a,{archived:!a.archived})}catch(e){showNotification(fail(e),'error')}
}
function raceEdit(a){
 if(!staff||busy)return
 modal.replaceChildren();dirty=false
 const form=el(modal,'form'),top=el(form,'div',null,'wrow wtop')
 el(top,'h2',a?'Editar raza':'Nueva raza')
 const cancel=()=>{if(!busy&&(!dirty||confirm('¿Descartar los cambios?')))modal.close()}
 btn(top,'Cerrar',cancel);modal.oncancel=e=>{e.preventDefault();cancel()};modal.onclose=()=>dirty=false
 form.oninput=form.onchange=()=>dirty=true
 const first=el(form,'div',null,'wgrid')
 const name=el(el(first,'label','Nombre','wfull'),'input')
 name.required=true;name.maxLength=160;name.value=a?.name||''
 const vis=visibilityField(first,a),inputs={}
 for(const [title,labels] of Object.entries(raceGroups)){
 el(form,'h3',title)
 const grid=el(form,'div',null,'wgrid')
 for(const k of labels){
 const wide=['Descripción','Historia','Aspecto','Genética y herencia'].includes(k)
 const input=el(el(grid,'label',k,wide?'wfull':''),wide||['Reproducción','Variantes y mestizaje','Habilidades innatas','Costumbres'].includes(k)?'textarea':'input')
 input.value=a?.details[k]||'';inputs[k]=input
 if(k==='Afinidades elementales')input.placeholder='Elementos separados por comas'
 }
 }
 const err=el(form,'p',null,'werror');err.setAttribute('role','alert')
 const bottom=el(form,'div',null,'wrow wbottom')
 btn(bottom,'Cancelar',cancel);el(bottom,'button','Guardar raza','wprimary').type='submit'
 form.onsubmit=async e=>{
 e.preventDefault()
 if(!name.value.trim()){err.textContent='Escribí un nombre.';return}
 const details={}
 for(const [k,i] of Object.entries(inputs))if(i.value.trim())details[k]=i.value.trim()
 form.inert=true
 try{await raceWrite(a,{name:name.value.trim(),visibility:vis.value,details})}catch(e){err.textContent=fail(e)}finally{form.inert=false}
 }
 modal.showModal();modal.scrollTop=0;name.focus()
}
function paint(){
 barWatch?.disconnect()
 observer?.disconnect()
 root.replaceChildren()
 if(raceMode){raceView();return}
 if(studio&&!civ){cartography();return}
 const p=place(active),hero=el(root,'div',null,'whero')
 const crumb=el(hero,'div',null,'wrow wcrumb')
 btn(crumb,'Inicio',()=>homeBtn.click())
 if(p)btn(crumb,civ?'Civilizaciones':'Atlas',()=>open())
 if(!civ)for(const a of chain(p).slice(0,-1))btn(crumb,a.name,()=>open(a.id))
 el(hero,'h1',p?p.name:civ?'Civilizaciones':'Atlas')
 el(hero,'p',p?[civ?'Civilizaciones':'',p.kind,access[p.visibility],mine(p)?'Tu ficha':''].filter(Boolean).join('  ·  '):civ?'Conocé los pueblos, sus costumbres y quién gobierna cada territorio.':'Explorá los territorios, sus habitantes y los caminos que los conectan.')
 let actions=el(hero,'div',null,'wrow')
 if(civ){
 if(!p){
 if(staff)btn(actions,'＋ Nueva civilización',()=>edit(),'wprimary')
 if(staff)btn(actions,'Elegir del Atlas',choosePlace)
 directory()
 }else{
 if(staff)btn(actions,detailed(p)?'Editar civilización':'Completar civilización',()=>edit(p),'wprimary')
 if(staff)btn(actions,'Archivar',()=>archive(p))
 btn(actions,'Ver en el Atlas',()=>switchTo(false,p.id))
 civilization(p)
 }
 return
 }
 btn(actions,p?.map_path?'Abrir mapa':place(p?.parent_id)?.map_path?'Mapa del territorio':'Mapas',()=>showMap(p?.map_path?p.id:place(p?.parent_id)?.map_path?p.parent_id:mapId))
 if(staff)btn(actions,p?'＋ Lugar dentro de este territorio':'＋ Nuevo lugar',()=>edit(null,p),'wprimary')
 if(p&&staff){btn(actions,'Editar',()=>edit(p));btn(actions,'Archivar',()=>archive(p))}
 if(p&&(isCiv(p)||staff))btn(actions,isCiv(p)?'Ver civilización':'Detallar como civilización',()=>isCiv(p)?switchTo(true,p.id):editCivilization(p))
 if(p)detail(p);else directory()
}
function directory(){
 const bar=el(root,'div',null,'wrow wbar'),q=el(bar,'input');q.type='search';q.placeholder=civ?'Buscar por nombre, cultura o personaje':'Buscar por lugar, descripción o personaje';q.setAttribute('aria-label',civ?'Buscar en Civilizaciones':'Buscar en el Atlas');q.value=term
 const collection=civ?places.filter(isCiv):places
 const typesHere=[...new Set(collection.map(p=>p.kind))].sort()
 select(bar,'Tipo de lugar',[['','Todos los tipos'],...typesHere.map(x=>[x,x])],filter,x=>{filter=x;draw()})
 select(bar,'Colección',civ?[['','Todas'],['own','Mis civilizaciones'],['pending','Por completar'],['done','Detalladas'],...(staff?[[ 'bin','Archivadas']]:[])]:[['','Todos los lugares'],['root','Territorios principales'],['map','Con mapa'],['own','Mis lugares'],...(staff?[[ 'bin','Archivados']]:[])],scope,x=>{scope=x;draw()})
 let area=el(root,'div')
 function draw(){
 area.replaceChildren()
 const rows=collection.filter(p=>(scope!=='pending'||!detailed(p))&&(scope!=='done'||detailed(p))&&p.archived===(scope==='bin')&&(!filter||filter===p.kind)&&
 (scope!=='own'||mine(p))&&(scope!=='map'||p.map_path)&&(scope!=='root'||!place(p.parent_id))&&
 norm([trail(p),p.kind,...Object.values(p.details).filter(v=>typeof v==='string'),...p.people.map(a=>person(a.id)?.name)].join(' ')).includes(norm(term)))
 if(!rows.length){
 let empty=el(area,'div',null,'wempty')
 if(!staff&&!collection.length)el(empty,'h2',civ?'Sin civilizaciones visibles':'Sin lugares visibles')
 else if(civ&&scope!=='bin'&&!collection.some(p=>!p.archived)){el(empty,'h2','Tu primera civilización');el(empty,'p','Los reinos e imperios del Atlas aparecen acá automáticamente. También podés elegir otro lugar para detallar su cultura.');btn(empty,'Elegir un lugar del Atlas',choosePlace)}
 else if(!places.length){el(empty,'h2','¿Por dónde empieza tu mundo?');el(empty,'p','Creá un continente, un reino o un lugar más pequeño. Podés agregar el mapa después.');btn(empty,'Crear el primer lugar',()=>edit())}
 else {el(empty,'h2',civ?'Sin civilizaciones en esta vista':'Sin lugares en esta vista');btn(empty,'Ver todos',()=>{term=scope=filter='';paint()})}
 return
 }
 el(area,'p',civ?(rows.length===1?'1 civilización':rows.length+' civilizaciones'):rows.length===1?'1 lugar':rows.length+' lugares','wcount')
 cards(area,rows)
 }
 q.oninput=()=>{term=q.value;draw()};draw()
}
function cards(p,rows){
 let list=el(p,'div',null,'wcards')
 for(let r of rows){
 const card=btn(list,'',()=>r.archived?archive(r):open(r.id),'wcard')
 let cover=el(card,'div',null,'wcover')
 if(r.images[0]||r.map_path){let img=el(cover,'img');img.loading='lazy';img.alt='';picture(img,r.images[0]||r.map_path)}
 else el(cover,'span','✧')
 let info=el(card,'div',null,'wpad')
 el(info,'small',[r.kind,r.archived?'Restaurar':r.visibility==='public'?'':access[r.visibility]].filter(Boolean).join(' · '))
 el(info,'strong',r.name)
 el(info,'span',civ?(detailed(r)?r.details['Forma de gobierno']||'Ver civilización →':'Por completar'):place(r.parent_id)?trail(place(r.parent_id)):r.map_path?'Mapa disponible':'Ver ficha →')
 }
}
function choosePlace(){
 modal.replaceChildren()
 modal.oncancel=null
 modal.onclose=()=>{dirty=false}
 const top=el(modal,'div',null,'wrow wtop')
 el(top,'h2','Elegir del Atlas')
 btn(top,'Cerrar',()=>modal.close())
 const grid=el(modal,'div',null,'wgrid')
 const options=places.filter(p=>!p.archived&&(staff||isCiv(p)))
 if(options.length){
 const picker=select(el(grid,'label','Lugar existente','wfull'),'Lugar existente',options.map(p=>[p.id,trail(p)+' · '+p.kind]),options[0].id,()=>{})
 btn(grid,'Continuar',()=>{
 const p=place(picker.value)
 modal.close()
 if(isCiv(p))open(p.id)
 else editCivilization(p)
 },'wprimary')
 }else el(grid,'p','Todavía no hay lugares propios disponibles.','wfull')
 btn(grid,'Abrir Atlas',()=>{modal.close();switchTo(false)})
 modal.showModal()
}
function editCivilization(p){edit(p,null,true)}
function civilization(p){
 const parent=place(p.parent_id)
 if(parent)btn(el(root,'div',null,'wrow wcount'),'Territorio · '+trail(parent),()=>switchTo(false,parent.id))
 if(!detailed(p)){
 const empty=el(root,'div',null,'wempty')
 el(empty,'h2','Civilización por completar')
 el(empty,'p',staff?'Usá «Completar civilización» para registrar cómo se gobierna este territorio y cómo vive su gente.':'Todavía no se registraron los detalles de esta civilización.')
 }
 function group(title,labels){
 const filled=labels.filter(k=>p.details[k])
 if(!filled.length)return
 el(root,'h2',title)
 const grid=el(root,'div',null,'wgrid')
 for(const k of filled){
 const tile=el(grid,'article',null,String(p.details[k]).length>180?'wfull':'')
 el(tile,'strong',k);el(tile,'p',p.details[k])
 }
 }
 group('Panorama',['Descripción','Población','Especies'])
 characters(p)
 for(const [title,labels] of Object.entries(sections))group(title,labels)
 group('Historia y vida en el territorio',shared.slice(3))
 const inside=children(p.id)
 if(inside.length){
 el(root,'h2','Lugares del Atlas')
 const links=el(root,'div',null,'wrow')
 for(const a of inside)btn(links,a.name+' · '+a.kind,()=>switchTo(false,a.id))
 }
}
function detail(p){
 const inside=children(p.id)
 if(p.map_path){
 el(root,'h2','Mapa de '+p.name)
 btn(root,'Abrir mapa interactivo',()=>showMap(p.id))
 let board=map(root,p.map_path,p.name)
 for(const a of inside)if(a.x!=null)pin(board,a,()=>open(a.id))
 if(staff&&!inside.length)el(root,'p','Agregá un lugar dentro de este territorio para ubicarlo en el mapa.','wcount')
 }
 if(p.images.length){
 const gallery=el(root,'div',null,'wrow wphotos')
 for(const path of p.images){let b=btn(gallery,'',()=>light(path,p.name)),img=el(b,'img');img.alt='Ampliar imagen de '+p.name;picture(img,path)}
 }
 const grid=el(root,'div',null,'wgrid')
 for(const label of fields)if(p.details[label]){let tile=el(grid,'article',null,['Historia','Descripción'].includes(label)?'wfull':'');el(tile,'strong',label);el(tile,'p',p.details[label])}
 characters(p)
 if(inside.length){el(root,'h2','Dentro de '+p.name);cards(root,inside)}
 if(!inside.length&&!p.images.length&&!p.map_path&&!grid.children.length&&!p.people.length)el(root,'p','Todavía no hay detalles para este lugar.','wstatus')
}
function characters(p,host=root){
 if(p.people.length){
 el(host,'h2','Personajes vinculados');let links=el(host,'div',null,'wrow')
 for(let a of p.people){let x=person(a.id);if(x)btn(links,x.name+' · '+a.role,()=>{leave();enterShelf();loadCharacterDetails(x.id,x.user_id)})
 else if(mine(p))el(links,'span','Ficha no disponible')}
 }
}
function light(path,name){
 const d=el(document.body,'dialog',null,'wlight');btn(d,'Cerrar',()=>d.close());let img=el(d,'img');img.alt=name;picture(img,path);d.onclose=()=>d.remove();d.showModal()
}
function map(p,path,name){
 const frame=el(p,'div',null,'wframe'),bar=el(frame,'div',null,'wrow'),scroll=el(frame,'div',null,'wscroll'),board=el(scroll,'div',null,'wmap')
 let zoom=100
 function resize(x){zoom=Math.max(100,Math.min(400,x));board.style.width=zoom+'%';reset.textContent=zoom+' %'}
 btn(bar,'−',()=>resize(zoom-50));let reset=btn(bar,'100 %',()=>resize(100));btn(bar,'＋',()=>resize(zoom+50));btn(bar,'Ampliar imagen',()=>light(path,name))
 const img=el(board,'img');img.alt='Mapa de '+name;img.draggable=false;picture(img,path)
 return board
}
function pin(board,a,click){
 let b=btn(board,'',click,'wpin');b.style.left=a.x+'%';b.style.top=a.y+'%';b.title=a.name;b.setAttribute('aria-label',a.name)
 let s=el(b,'span',a.name);if(a.x>55)s.style.right='100%';else s.style.left='100%'
 return b
}
async function archive(p){
 if(busy||!staff||!confirm(p.archived?'¿Restaurar «'+p.name+'»?':'¿Archivar «'+p.name+'»? Sus lugares internos seguirán disponibles. Podés restaurarlo después.'))return
 busy=true
 try{await update(p,{archived:!p.archived});active=p.archived?p.id:null;scope='';await reload()}catch(e){showNotification(fail(e),'error')}finally{busy=false}
}
async function update(p,patch){
 const {data,error}=await supabaseClient.from('world_places').update(patch).eq('id',p.id).eq('revision',p.revision).select('id').maybeSingle()
 if(error)throw error;if(!data)throw Error('Esta ficha cambió en otra sesión. Volvé a abrirla antes de guardar.')
 return data.id
}
function edit(old=null,parent=null,asCiv=civ,cart=null){
 if(!actor||busy||!staff)return
 const user=actor
 modal.replaceChildren();dirty=false
 const form=el(modal,'form'),top=el(form,'div',null,'wrow wtop')
 el(top,'h2',cart?.upload?(old?'Mapa de '+old.name:'Nuevo mapa'):asCiv?(old?'Civilización · '+old.name:'Nueva civilización'):old?'Editar lugar':'Nuevo lugar')
 const cancel=()=>{if(!busy&&(!dirty||confirm('¿Descartar los cambios de la ficha?')))modal.close()}
 btn(top,'Cerrar',cancel)
 modal.oncancel=e=>{e.preventDefault();cancel()};modal.onclose=()=>{clearURLs();dirty=false}
 form.oninput=form.onchange=()=>dirty=true
 if(asCiv)el(form,'p',old?'Esta ficha comparte nombre, tipo, ubicación, visibilidad, personajes e historia con el Atlas.':'Se creará un lugar en el Atlas. Si ya existe, cancelá y usá «Elegir del Atlas».','civ-note')
 let grid=el(form,'div',null,'wgrid')
 function input(label,value='',tag='input',wide=false){
 let l=el(grid,'label',label,wide?'wfull':''),i=el(l,tag);i.value=value;return i
 }
 const name=input('Nombre',old?.name),kind=input('Tipo de lugar',old?.kind??(asCiv?'Reino':cart?.upload?'Mapa mundial':''))
 name.required=kind.required=true;name.maxLength=160;kind.maxLength=80
 kind.placeholder='Elegí o escribí un tipo';kind.setAttribute('list','world-types')
 let dl=el(grid,'datalist');dl.id='world-types';[...new Set(asCiv?[...polities,...types]:[...types,...polities])].forEach(t=>dl.append(new Option(t,t)))
 let parentId=old?.parent_id||parent?.id||'',x=old?.x??cart?.point?.[0]??null,y=old?.y??cart?.point?.[1]??null
 let choices=places.filter(a=>!a.archived&&(!old||!chain(a).includes(old))).map(a=>[a.id,trail(a)])
 if(parentId&&!place(parentId))choices.push([parentId,'Territorio no disponible'])
 select(el(grid,'label','Ubicación'),'Territorio mayor',[['','Sin territorio mayor'],...choices],parentId,v=>{parentId=v;x=y=null;locate()})
 let vis=visibilityField(grid,old)
 el(grid,'small','Cada lugar tiene su propia privacidad. Si el territorio superior está oculto, se omiten su nombre y la posición del marcador. Se mantienen los permisos de administración.','wfull')
 let locator=el(grid,'div',null,'wfull')
 function locate(){
 locator.replaceChildren();let a=place(parentId)
 if(!a?.map_path){if(a)el(locator,'small','El territorio elegido todavía no tiene mapa.');return}
 el(locator,'strong','Posición en '+a.name);el(locator,'p','Tocá el mapa para ubicar el lugar o completá sus coordenadas.')
 let board=map(locator,a.map_path,a.name),bar=el(locator,'div',null,'wrow')
 const inputs=['Horizontal (%)','Vertical (%)'].map((t,j)=>{let i=el(el(bar,'label',t),'input');i.type='number';i.min=0;i.max=100;i.step='any';i.value=(j?y:x)??'';i.oninput=()=>{let v=i.value===''?null:+i.value;if(j)y=v;else x=v;mark()};return i})
 function mark(){board.querySelector('.wpin')?.remove();if(x!=null&&y!=null)pin(board,{name:name.value||'Aquí',x,y},()=>{})}
 function set(a,b){dirty=true;x=a;y=b;inputs[0].value=x??'';inputs[1].value=y??'';mark()}
 btn(bar,'Quitar marcador',()=>set(null,null))
 board.classList.add('wplacing')
 board.onclick=e=>{if(e.target.tagName!=='IMG')return;const r=board.getBoundingClientRect();set(+((e.clientX-r.left)*100/r.width).toFixed(3),+((e.clientY-r.top)*100/r.height).toFixed(3))}
 mark()
 }
 locate()
 const values={}
 if(asCiv){
 for(const [title,labels] of Object.entries({...sections,'Información compartida con el Atlas':shared})){
 el(form,'h3',title)
 grid=el(form,'div',null,'wgrid')
 for(const k of labels)values[k]=input(k,old?.details[k],expanded.includes(k)?'textarea':'input',['Descripción','Historia'].includes(k))
 }
 }else for(let label of fields)values[label]=input(label,old?.details[label],['Clima','Población','Especies','Recursos','Organizaciones','Acceso'].includes(label)?'input':'textarea',['Descripción','Historia'].includes(label))
 el(form,'h3','Habitantes y gobernantes')
 let attached=structuredClone(old?.people||[]),list=el(form,'div',null,'wrow')
 function draw(){
 list.replaceChildren()
 attached.forEach((a,i)=>btn(list,(person(a.id)?.name||'Ficha no disponible')+' · '+a.role+' ×',()=>{attached.splice(i,1);dirty=true;draw()}))
 }
 draw()
 const row=el(form,'div',null,'wrow'),search=el(row,'input');search.placeholder='Filtrar personajes';search.setAttribute('aria-label','Filtrar personajes')
 const link=select(row,'Personaje',[],'',()=>{}),role=select(row,'Rol',roles.map(r=>[r,r]),roles[0],()=>{})
 search.oninput=()=>{link.length=0;link.add(new Option('Elegí un personaje',''));for(let a of people)if(norm(a.name).includes(norm(search.value)))link.add(new Option(a.name,a.id))};search.oninput()
 btn(row,'Vincular',()=>{if(!link.value||attached.some(a=>a.id===link.value&&a.role===role.value))return;attached.push({id:link.value,role:role.value});dirty=true;draw()})
 if(!asCiv)el(form,'h3','Mapa e imágenes')
 if(!asCiv)el(form,'small','JPG, PNG o WebP de hasta 15 MB por archivo. El mapa se utiliza para ubicar los lugares interiores.')
 let photos=[...(old?.images||[])],plan=old?.map_path||null
 const files=new Map()
 function uploads(title,isMap){
 let block=el(form,'div',null,'wmedia'),label=el(block,'label',title),file=el(label,'input'),box=el(block,'div',null,'wrow wphotos')
 file.type='file';file.multiple=!isMap;file.accept='image/jpeg,image/png,image/webp'
 function show(){
 box.replaceChildren()
 for(let path of isMap?(plan?[plan]:[]):photos){
 const wrap=el(box,'div'),img=el(wrap,'img');img.alt=title;picture(img,path)
 btn(wrap,'Quitar',()=>{if(isMap)plan=null;else photos=photos.filter(a=>a!==path);dirty=true;show()})
 }
 }
 file.onchange=()=>{
 for(const f of file.files){
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15728640){status.textContent='Revisá el formato y el tamaño de '+f.name;continue}
 if(!isMap&&photos.length>=12){status.textContent='Podés agregar hasta 12 imágenes.';break}
 let url=URL.createObjectURL(f);urls.push(url);files.set(url,f);if(isMap)plan=url;else photos.push(url)
 }
 file.value='';show()
 };show()
 }
 if(!asCiv){
 uploads('Mapa del lugar',true)
 if(cart?.upload)grid.before(form.querySelector('.wmedia'))
 uploads('Galería',false)
 }
 let status=el(form,'p',null,'werror');status.setAttribute('role','alert')
 const bottom=el(form,'div',null,'wrow wbottom');btn(bottom,'Cancelar',cancel);let save=el(bottom,'button',asCiv?'Guardar civilización':'Guardar lugar','wprimary');save.type='submit'
 const uploaded=new Map()
 async function upload(path){
 if(!files.has(path))return path
 if(uploaded.has(path))return uploaded.get(path)
 const f=files.get(path),dest=user+'/'+crypto.randomUUID()
 const {error}=await bucket().upload(dest,f,{contentType:f.type,upsert:false})
 if(error)throw error;uploaded.set(path,dest);return dest
 }
 form.onsubmit=async e=>{
 e.preventDefault();if(busy||user!==currentUser?.id)return
 if(cart?.upload&&!plan){status.textContent='Elegí una imagen para el mapa.';return}
 if(!name.value.trim()||!kind.value.trim()){status.textContent='Completá el nombre y el tipo de lugar.';return}
 if((x==null)!==(y==null)){status.textContent='Completá ambas coordenadas o quitá el marcador.';return}
 if(old?.map_path&&plan!==old.map_path&&children(old.id).some(a=>a.x!=null)&&!confirm('Los marcadores conservarán sus posiciones relativas. ¿Continuar?'))return
 busy=true;form.inert=true;status.textContent='Guardando…'
 try{
 const details={...old?.details}
 for(const [k,i] of Object.entries(values)){
 if(i.value.trim())details[k]=i.value.trim()
 else delete details[k]
 }
 if(asCiv)details.civilization=true
 const patch={name:name.value.trim(),kind:kind.value.trim(),parent_id:parentId||null,x,y,visibility:vis.value,details,people:attached,images:[],map_path:await upload(plan)}
 for(let path of photos)patch.images.push(await upload(path))
 if(currentUser?.id!==user||actor!==user)return
 let saved
 if(old)saved=await update(old,patch)
 else{const {data,error}=await supabaseClient.from('world_places').insert(patch).select('id').single();if(error)throw error;saved=data.id}
 if(actor!==user)return
 dirty=false;modal.close();if(asCiv!==civ)mode(asCiv);active=saved;studio=!!cart
 if(cart)mapId=cart.returnMap||(cart.upload?saved:parentId)
 filter=scope=term='';await reload();window.scrollTo(0,0)
 }catch(e){status.textContent=fail(e)}finally{busy=false;form.inert=false}
 }
 modal.showModal();modal.scrollTop=0;name.focus({preventScroll:true})
}
window.addEventListener('beforeunload',e=>{if(modal.open&&(busy||dirty)){e.preventDefault();e.returnValue=true}})
})()

