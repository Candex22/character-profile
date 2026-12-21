// Datos ampliados de cada apartado. Las claves de registro son estables aunque se reordenen.
const atlas=(()=>{
const id=x=>document.getElementById(x),key=k=>'cp_'+k+'_data',newId=()=>crypto.randomUUID()
const mastery='Dominio:Inicial/Básico/Intermedio/Avanzado/Experto/Maestro/Absoluto'
const power='Origen:*Innato/Hereditario/Aprendido/Adquirido/Artificial/Prestado|Estado:*Dormido/Despertado/En aprendizaje/Dominado/Evolucionado/Sellado/Perdido|Conoce su capacidad:?|Puede usarla:?|'+mastery+'|Puede entrenarla:?|Procedencia, genética o experimento:long|Activación o recuperación:long'
const skill='name=Nombre|type=Tipo libre|Sistema o disciplina|Funcionamiento:*Activo/Pasivo/Reactivo|parentId=Deriva de:parent|description=Descripción:long|image=Referencia:img|'+power+'|Afinidades relacionadas (opcional):elements|Otros elementos|Costo de maná|Costo físico|Alcance|Área|Duración|Preparación|Recarga|Requisitos|Limitaciones|Efectos secundarios|Contramedidas'
const photo='Título|Álbum|Descripción:long|Fecha narrativa:date|Edad|Artista|Etiquetas:list|Personajes:people|Favorita:?|Canon:Canónica/Alternativa/Boceto/Descartada|Referencia para:*Rostro/Cuerpo/Cabello/Ojos/Vestimenta/Expresiones/Anatomía|Prioridad:num'
const schema=`personal;Identidad;Nombres|Apellido|Segundo apellido|Nombre de nacimiento|Títulos:list|Sexo|Género|Subraza|Casa o clan|Nacionalidades:list|Lugar de nacimiento|Ocupaciones:list|Religión
personal;+Apodos y alias;Nombre|Clase:Apodo/Alias/Identidad falsa|Quién lo usa|Motivo
personal;+Ascendencia;Linaje o especie|Proporción:pct|Notas
personal;+Idiomas;Idioma|${mastery}|Escritura|Habla
personal;Cronología;Nacimiento:date|Fecha de referencia:date|Edad aparente|Edad biológica|Esperanza de vida|Envejecimiento
personal;+Organizaciones;Nombre|Cargo|Lealtad|Período|Notas
state;Escena actual;Escena|Actualización:date|Otros estados físicos:list|Emociones simultáneas:list|Acompañantes:people|Parejas:people|Vínculo sentimental:bond|Notas temporales:long
state;+Muertes y resurrecciones;Suceso:Muerte/Resurrección|Fecha:date|Causa|Circunstancias:long|Secuelas
state;+Historial narrativo;Acontecimiento|Fecha:date|Lugar|Situación:long|Personajes:people
appearance;Cuerpo;Constitución|Silueta|Musculatura|Proporciones|Postura|Forma de caminar|Lateralidad|Anatomía especial:long
appearance;Rostro;Forma|Frente|Cejas|Forma de ojos|Heterocromía:?|Iris izquierdo|Color izquierdo:color|Iris derecho|Color derecho:color|Pupilas|Pestañas|Nariz|Labios|Mejillas|Mandíbula|Mentón|Orejas|Dientes|Expresión habitual|Asimetrías
appearance;Cabello y piel;Cabello:color|Tono secundario|Color secundario:color|Textura|Largo|Vello facial|Piel:color|Subtono|Pecas|Lunares|Maquillaje|Rasgos sobrenaturales
appearance;+Marcas corporales;Nombre|Tipo:Cicatriz/Tatuaje/Piercing/Marca de nacimiento/Otra|Zona|Lado|Descripción:long|Origen|Fecha:date|Imagen:img|Visibilidad|Significado
appearance;+Atuendos;Nombre|En uso:?|Tipo|Descripción:long|Materiales:list|Colores:list|Accesorios:list|Imagen:img
appearance;+Transformaciones;Nombre|Condición|Descripción:long|Duración|Imagen:img
appearance;+Salud permanente;Condición|Origen|Síntomas|Tratamiento|Secuelas
voice;Expresión;Timbre|Tono|Volumen|Muletillas:list|Vocabulario|Risa|Trato hacia los demás|Gestos|Audio de referencia:url|Frases:list|Diálogo de ejemplo:long
core;Motivaciones y creencias;Deseo|Motivaciones|Valores:list|Código moral|Límites|Contradicciones|Inseguridades|Complejos|Culpa|Arrepentimientos|Autoimagen|Filosofía|Creencias
core;+Prioridades ordenadas;Prioridad|Razón
core;Capas de personalidad;En público:long|En privado:long|A solas:long|En pareja|Con familia|Con desconocidos|Con subordinados|Con superiores|Con enemigos|Bajo presión
core;Gustos y costumbres;Comidas|Bebidas|Colores|Animales|Aficiones|Pasatiempos|Música|Lugares|Objetos|Aversiones|Manías|Costumbres|Rutina|Sueño|Supersticiones|Vicios|Pequeños placeres|Notas:long
core;+Metas a largo plazo;Nombre|Descripción:long|Motivación|Prioridad|Obstáculos|Personas:people|Progreso:pct|Estado:Pendiente/Activa/Lograda/Fallida/Abandonada/Suspendida
emotions;+Registro emocional;Emoción:suggest|Intensidad:ten|Frecuencia|Control:ten|Expresión:long
triggers;+Causas y reacciones;Emoción o señal:suggest|Causa|Reacción:long
traits;+Otros rasgos;Nombre|Valor:scale|Descripción
family;Familia y legado;Familia de origen|Familia actual|Posición|Papel actual|Papel deseado|Tradiciones|Tabúes|Conflictos|Expectativas|Legado|Herencia
bonds;+Historia compartida;Título|Vínculo:bond|Etapa:Primer encuentro/Promesa/Deuda/Secreto/Ruptura/Reconciliación/Hito|Fecha:date|Detalles:long
bonds;+Reputación;Grupo o lugar|Percepción|Motivo
bonds;+Mascotas y compañeros;Nombre|Especie|Relación|Imagen:img|Notas
mana;Reservas y manifestación;Reserva máxima|Reserva actual|Regeneración|Color:color|Manifestación:long|Sobrecarga|Restricciones
warrior;Capacidades físicas;Fuerza|Velocidad|Resistencia|Agilidad|Flexibilidad|Coordinación|Reflejos|Precisión|Percepción|Recuperación
warrior;+Formación y competencias;Nombre|Área:area|${mastery}|Estudios o entrenamiento|Notas
warrior;+Estilos de combate;Estilo|Arma principal|Armas secundarias:list|Distancia preferida|Entrenamiento|Experiencia|Especialización|Debilidades
warrior;+Inventario y equipo;Nombre|Tipo|Cantidad:num|Equipado:?|Descripción:long|Imagen:img
warrior;+Resistencias y limitaciones;Nombre|Tipo:Debilidad/Resistencia/Inmunidad/Limitación/Maldición/Enfermedad/Discapacidad/Condición especial|Efecto:long|Condiciones
elements;+Otras afinidades;Nombre|Clase:Elemento/Subelemento|${power}
story;Resumen y etapas;Resumen:long|Orígenes:long|Inicio:long|Desarrollo:long|Presente:long
story;+Capítulos;Título|Período|Edad|Lugar|Participantes:people|Texto:long|Imagen:img
story;+Línea temporal;Evento|Fecha:date|Edad|Lugar|Participantes:people|Consecuencias:long
story;+Versiones de los hechos;Título|Versión pública:long|Creencias:long|Rumores:long
story;+Secretos;Título|Verdad:long|Quién lo sabe:people|Revelación
story;+Notas de autor;Título|Clase:Idea/Escena/Final alternativo/Inspiración/Inconsistencia/Descartado/Cambio de canon|Notas:long
story;+Patrimonio;Bien|Propiedad|Riqueza|Moneda|Detalles`.split(/\r?\n/).map(line=>line.split(';'))
for(const [title,names] of Object.entries({'Dimensiones independientes':'Lógica Emotividad Intuición Análisis Expresividad Escucha Escepticismo Confianza Optimismo Pesimismo Multitarea Enfoque Empatía Desapego Disciplina Indisciplina Idealismo Pragmatismo','Sociales':'Carisma Liderazgo Persuasión Sociabilidad Dominancia Cooperación Manipulación','Emocionales':'Sensibilidad Resiliencia Autocontrol Impulsividad Paciencia Estabilidad Vulnerabilidad','Morales':'Honestidad Lealtad Compasión Justicia Crueldad Generosidad Egoísmo','Intelectuales':'Creatividad Curiosidad Memoria Concentración Flexibilidad Ingenio Astucia'}))schema.push(['traits',title,names.split(' ').map(n=>n+':scale').join('|')])
let c,links=[],users=[],busy=0,selected=new Set(),album=''
const suggestions={suggest:'Ira Alegría Miedo Tristeza Sorpresa Asco Amor Celos Envidia Vergüenza Orgullo Culpa Ansiedad Frustración Nostalgia Ternura Desprecio Afecto'.split(' '),area:'Artes Ciencias Oficios Supervivencia Política Estrategia Comercio Medicina'.split(' ')}
const el=(p,t,v,cls)=>{let x=document.createElement(t);p.append(x);if(v!=null)x.textContent=v;if(cls)x.className=cls;return x}
const btn=(p,t,f)=>{let b=el(p,'button',t);b.type='button';b.onclick=f;return b},grid=p=>el(p,'div',null,'axgrid'),error=e=>showNotification(e.message||String(e),'error')
const has=v=>Array.isArray(v)?v.length:v!=null&&v!=='', assign=(r,k,v)=>{if(has(v))r[k]=v;else delete r[k]}
function details(p,t,open=false){let d=el(p,'details',null,'ax');el(d,'summary',t);d.open=open;return d}
function select(p,label,opts,v,set,multi=false){
 let l=el(p,'label',label),i=el(l,'select');i.multiple=multi
 i.fill=()=>{i.length=0;if(!multi)i.add(new Option('Sin definir',''));for(let [a,b] of opts()){let o=new Option(b,a);i.add(o);o.selected=multi?(v||[]).includes(String(a)):String(v)===String(a)}}
 i.fill();i.onchange=()=>{v=multi?[...i.selectedOptions].map(o=>o.value):i.value;set(v)};return i
}
const elements=()=>({...ELEMENT_LABELS,...SUBELEMENT_LABELS})
function options(t,r){
 if(t==='people')return links.filter(x=>x.id!==c.id).map(x=>[x.id,x.name])
 if(t==='bond')return c.family_bonds.map(x=>[x.id,x.name+' · '+x.relationship])
 if(t==='parent'){let banned=new Set([r.id]);for(let i=0;i<c.unique_skills.length;i++)for(let x of c.unique_skills)if(banned.has(x.parentId))banned.add(x.id);return c.unique_skills.filter(x=>!banned.has(x.id)).map(x=>[x.id,x.name||'Sin nombre'])}
 if(t==='elements')return Object.entries(elements())
 return (t==='?'?['Sí','No','Desconocido']:t.replace(/^\*/,'').split('/')).map(v=>[v,v])
}
function field(p,r,s,change,refresh){
 let [a,t='text']=s.split(':'),[k,label=k]=a.split('='),v=r[k]
 if(!editMode&&!has(v))return
 const set=x=>{assign(r,k,x);change()}
 const multi=t.startsWith('*')||['people','elements'].includes(t)
 if(multi||t==='?'||t.includes('/')||['parent','bond'].includes(t)){
 let opts=()=>options(t,r)
 if(editMode){
 if(multi&&t!=='people'){
 let box=el(p,'fieldset',null,'wide');el(box,'legend',label)
 for(const [b,title] of opts()){let l=el(box,'label',null,'chip'),i=el(l,'input');i.type='checkbox';i.checked=(v||[]).includes(b);l.append(title);i.value=b;i.onchange=()=>set([...box.querySelectorAll(':checked')].map(z=>z.value))}
 }else{
 let i=select(p,label,opts,v,x=>{set(x);if(k==='Formato')delete r.Valor;if(t==='parent'||k==='Formato')refresh()},multi)
 if(['people','bond','parent'].includes(t)){i.className='axref';i.onfocus=i.fill}
 }
 }else{
 let out=el(el(p,'label',label),'span',null,'axref')
 out.fill=()=>out.textContent=(multi?v:[v]).map(z=>opts().find(([b])=>String(b)===String(z))?.[1]||'Referencia no disponible').join(' · ');out.fill()
 }
 return
 }
 let l=el(p,'label',label,['long','img','date'].includes(t)?'wide':'')
 if(t==='img'){
 if(v){let im=el(l,'img');cpMedia.show(im,v,true);im.onclick=e=>{e.preventDefault();cpMedia.zoom(v)}}
 if(editMode){let f=el(l,'input');f.type='file';f.accept='image/*';f.onchange=async()=>{if(!f.files[0])return;busy++;try{let src=await readImage(f.files[0]);if(src&&l.isConnected){set(src);refresh()}}catch(e){error(e)}finally{busy--}};if(v)btn(l,'Quitar imagen',()=>{set('');refresh()})}return
 }
 if(!editMode){
 let out=el(l,'span',t==='date'?[v.d||'–',v.m||'–',v.y??'–'].join('/'):(Array.isArray(v)?v.join(' · '):v)+(t==='pct'?' %':''))
 if(t==='color'&&/^#[0-9a-f]{6}$/i.test(v))out.style.borderLeft='22px solid '+v
 if(t==='url'&&/^https?:\/\//i.test(v)){out.textContent='';let a=el(out,'a','Escuchar referencia');a.href=v;a.target='_blank';a.rel='noopener noreferrer'}
 return
 }
 if(t==='date'){
 let row=el(l,'div',null,'axrow')
 for(let [n,h] of [['d','Día'],['m','Mes 1–13'],['y','Año']]){let i=el(row,'input');i.type='number';i.placeholder=h;i.setAttribute('aria-label',label+' · '+h);i.value=v?.[n]??'';i.oninput=()=>{let obj={...r[k]};if(i.value){let x=Math.trunc(+i.value);if(n!=='y')x=Math.max(1,x);if(n==='m')x=Math.min(13,x);if(x!==+i.value)i.value=x;obj[n]=x}else delete obj[n];set(Object.keys(obj).length?obj:null)}}
 return
 }
 let i=el(l,t==='long'?'textarea':'input');i.value=Array.isArray(v)?v.join(', '):v??''
 if(t==='list')i.placeholder='Separá con comas'
 if(Object.hasOwn(suggestions,t)){let dl=el(l,'datalist');dl.id=newId();for(let x of suggestions[t])dl.append(new Option(x,x));i.setAttribute('list',dl.id)}
 if(t==='color'){let picker=el(l,'input');picker.type='color';if(v)picker.value=v;picker.oninput=()=>{i.value=picker.value;set(i.value)};i.placeholder='#RRGGBB'}
 let numeric=['scale','num','ten','pct'].includes(t)
 if(numeric){i.type='number';if(t!=='num'){i.min=0;i.max=t==='ten'?10:100;i.placeholder='0 – '+i.max}}
 i.oninput=()=>{let x=i.value;if(numeric&&x!==''){x=Number(x);if(i.max)x=Math.min(+i.max,Math.max(0,x));if(+i.value!==x)i.value=x}set(t==='list'?x.split(',').map(z=>z.trim()).filter(Boolean):x)}
}
function form(p,title,r,s,change,refresh){
 let g=grid(p);for(let token of s.split('|'))field(g,r,token,change,refresh)
 if(title==='Campos propios'&&r.Formato){
 let t=['text','long','num','pct','date','color','img','people','list','?','select','multi']['Texto/Párrafo/Número/Porcentaje/Fecha/Color/Imagen/Personajes/Lista/Decisión/Opción/Opciones'.split('/').indexOf(r.Formato)]
 if(['select','multi'].includes(t)){
 field(g,r,'Alternativas:list',change,refresh)
 if(editMode){let i=select(g,'Valor',()=>(r.Alternativas||[]).map(x=>[x,x]),r.Valor,x=>{assign(r,'Valor',x);change()},t==='multi');i.onfocus=i.fill}else field(g,r,'Valor',change,refresh)
 }else field(g,r,'Valor:'+t,change,refresh)
 }
 if(!editMode)return
 if(title==='Identidad')btn(p,'Usar nombre completo',()=>{let name=[r.Nombres,r.Apellido,r['Segundo apellido']].filter(Boolean).join(' ');if(name)id('character-name').textContent=name})
 if(title==='Rostro')btn(p,'Copiar izquierdo al derecho',()=>{for(let a of ['Iris','Color'])assign(r,a+' derecho',r[a+' izquierdo']);change();refresh()})
 if(title==='Cronología')btn(p,'Calcular edad y completar nacimiento',()=>{
 let a=r.Nacimiento,b=r['Fecha de referencia'];if(![a,b].every(z=>z&&['d','m','y'].every(k=>has(z[k]))))return error('Completá ambas fechas.')
 let age=b.y-a.y-Number(b.m<a.m||b.m===a.m&&b.d<a.d);if(age<0)return error('La referencia es anterior al nacimiento.')
 id('character-age').textContent=age;id('character-birthday').textContent=[a.d,a.m,a.y].join('/')})
 if(title==='Historial narrativo')btn(p,'Copiar situación actual',()=>{r.Situación=Object.entries(c.cp_state).filter(([k,v])=>k!=='tagsX'&&typeof v==='string'&&v).map(([,v])=>v).join(' · ');r.Lugar=id('character-location').textContent;change();refresh()})
 let bar=grid(p)
 let sel=select(bar,'Visibilidad del registro',()=>Object.entries(cpModes).filter(([v])=>!['public','inherit'].includes(v)),r.acl?.mode,x=>{if(x)r.acl={mode:x,users:[]};else delete r.acl;change();refresh()});sel.options[0].text='Heredar del apartado'
 if(r.acl?.mode==='custom')select(bar,'Usuarios',()=>users.map(u=>[u.account,u.username]),r.acl.users,x=>{r.acl.users=x;change()},true).className='axusers'
}
function section(p,k,title,s){
 let many=title.startsWith('+');title=title.replace(/^\+/,'')
 const rows=c[key(k)]??=[],list=rows.filter(r=>r.kind===title)
 if(!editMode&&!list.length)return
 const panel=details(p,title),body=el(panel,'div')
 function draw(focus){
 body.replaceChildren()
 const entries=rows.filter(r=>r.kind===title)
 if(!many&&!entries.length)entries.push({kind:title,id:newId()})
 for(const r of entries){
 let card=many?details(body,r.Nombre||r.Título||r.Evento||r.Acontecimiento||r.Emoción||r.Prioridad||title,r===focus):body
 const change=()=>{if(!rows.includes(r))rows.push(r)
 if(!many&&!Object.keys(r).some(n=>!['kind','id','acl'].includes(n)))rows.splice(rows.indexOf(r),1)
 if(many)card.firstChild.textContent=r.Nombre||r.Título||r.Evento||r.Acontecimiento||r.Emoción||r.Prioridad||title}
 form(card,title,r,s,change,()=>draw(r))
 if(editMode&&many){
 for(let [t,d] of [['↑',-1],['↓',1]])btn(card,t,()=>{const other=entries[entries.indexOf(r)+d];if(other){let i=rows.indexOf(r),j=rows.indexOf(other);[rows[i],rows[j]]=[other,r];draw(r)}})
 btn(card,'Quitar',()=>{if(confirm('¿Quitar este registro?')){rows.splice(rows.indexOf(r),1);draw()}})
 }
 }
 if(editMode&&many)btn(body,'＋ Agregar',()=>{let r={kind:title,id:newId()};if(['Notas de autor','Secretos'].includes(title))r.acl={mode:'private'};rows.push(r);draw(r);body.querySelector('details[open] input')?.focus()})
 }
 draw()
}
function affinities(){
 let p=id('ax-affinity');p.replaceChildren()
 if(editMode)el(p,'small','Marcá las afinidades que posee. Podés registrar su dominio incluso si todavía no sabe usarlas.')
 const rows=c.cp_elements_data||[]
 for(let input of document.querySelectorAll('.element-checkbox,.subelement-checkbox')){
 let n=input.dataset.element||input.dataset.subelement,kind='afinidad.'+n
 let r=rows.find(x=>x.kind===kind)||{kind,id:newId()}
 input.onchange=()=>{if(!input.checked&&rows.includes(r)){if(!confirm('¿Retirar esta afinidad y sus detalles?')){input.checked=true;return}rows.splice(rows.indexOf(r),1)}affinities()}
 if(!input.checked||(!editMode&&!rows.includes(r)))continue
 let panel=details(p,elements()[n]+(r.Estado?.length?' · '+r.Estado.join(', '):''))
 form(panel,kind,r,power,()=>{if(!rows.includes(r))rows.push(r);panel.firstChild.textContent=elements()[n]+(r.Estado?.length?' · '+r.Estado.join(', '):'')},()=>{affinities();[...p.children].find(x=>x.firstChild?.textContent.startsWith(elements()[n]))?.setAttribute('open','')})
 }
}
function skills(focus){
 let p=id('unique-skills-container'),rows=c.unique_skills;p.replaceChildren();p.classList.add('axhost')
 const visited=new Set()
 function tree(parent,r){
 if(visited.has(r))return;visited.add(r)
 const label=()=>(r.name||'Nueva habilidad')+(r.type?' · '+r.type:'')+(r.Estado?.length?' · '+r.Estado.join(', '):'')
 const box=details(parent,label(),r===focus)
 if(r===focus)for(let a=box.parentElement;a&&a!==p;a=a.parentElement)if(a.tagName==='DETAILS')a.open=true
 if(editMode){
 btn(box,'＋ Derivada',()=>addSkill(r.id))
 btn(box,'Quitar',()=>{if(confirm('¿Quitar la habilidad y conservar sus derivadas?')){rows.splice(rows.indexOf(r),1);for(let x of rows)if(x.parentId===r.id)delete x.parentId;skills()}})
 }
 form(box,'Habilidad',r,skill,()=>box.firstChild.textContent=label(),()=>skills(r))
 if(r===focus)box.querySelector('input')?.focus()
 for(let x of rows)if(x.parentId&&x.parentId===r.id)tree(box,x)
 }
 for(let x of rows)if(!x.parentId||!rows.some(a=>a.id===x.parentId))tree(p,x)
 for(let x of rows)tree(p,x)
 if(!rows.length)el(p,'small',editMode?'Agregá cualquier habilidad, sea elemental o de otro sistema.':'Sin habilidades registradas.')
}
function addSkill(parentId){if(!editableDraft())return;let r={id:newId()};if(parentId)r.parentId=parentId;c.unique_skills.push(r);skills(r)}

const src=r=>typeof r==='string'?r:r.src
async function crop(r){
 const owner=c,img=new Image();img.crossOrigin='anonymous';img.src=await cpMedia.signed(src(r),'full');await img.decode();if(owner!==editableDraft())return
 const d=el(document.body,'dialog',null,'vb-dialog axhost');el(d,'strong','Encuadre circular · El retrato usa la visibilidad de la ficha.')
 const cv=el(d,'canvas');cv.width=cv.height=720;cv.style='display:block;width:min(70vw,36vh);border-radius:50%;margin:auto'
 const a=['Zoom','Horizontal','Vertical'].map((t,j)=>{let l=el(d,'label',t),i=el(l,'input');i.type='range';i.min=j?0:100;i.max=j?100:400;i.value=j?50:100;i.oninput=paint;return i})
 function paint(){let size=Math.min(img.width,img.height)*100/a[0].value;cv.getContext('2d').drawImage(img,(img.width-size)*a[1].value/100,(img.height-size)*a[2].value/100,size,size,0,0,720,720)}
 paint();btn(d,'Usar de retrato',()=>{if(owner===editableDraft()){c.image=cv.toDataURL('image/webp',.95);cpMedia.show(id('character-main-image'),c.image)}d.close()});btn(d,'Cancelar',()=>d.close());d.onclose=()=>d.remove();d.showModal()
}
function gallery(focus){
 const p=id('character-gallery'),rows=c.gallery;p.replaceChildren();p.classList.add('axhost')
 const bar=el(p,'div',null,'axrow wide')
 select(bar,'Álbum',()=>[...new Set(rows.map(r=>r.Álbum).filter(Boolean))].map(x=>[x,x]),album,x=>{album=x;gallery()}).options[0].text='Todos'
 const picks=()=>rows.filter(r=>selected.has(r)&&!r.trash)
 btn(bar,'Comparar',()=>{if(picks().length!==2)return error('Seleccioná dos imágenes.');const d=el(document.body,'dialog',null,'vb-dialog');btn(d,'Cerrar',()=>d.close());let line=grid(d);for(let r of picks()){let i=el(line,'img');i.style='width:100%;max-height:70vh;object-fit:contain';cpMedia.show(i,src(r))}d.onclose=()=>d.remove();d.showModal()})
 if(editMode)btn(bar,'A papelera',()=>{if(!picks().length||!confirm('¿Enviar la selección a la papelera?'))return;for(let r of picks())meta(r).trash=true;selected.clear();gallery()})
 function meta(r){if(typeof r!=='string')return r;const m={id:newId(),src:r};rows[rows.indexOf(r)]=m;if(selected.delete(r))selected.add(m);return m}
 const list=el(p,'div',null,'axphotos wide'),bin=editMode?details(p,'Papelera · '+rows.filter(r=>r.trash).length):null
 for(let r of rows){
 if(r.trash&&!editMode||album&&!r.trash&&album!==r.Álbum)continue
 const card=el(r.trash?bin:list,'div',null,'axphoto'),image=el(card,'img');cpMedia.show(image,src(r),true);image.alt=r.Título||'Ilustración'
 if(r.trash){btn(card,'Recuperar',()=>{delete r.trash;album='';gallery()});continue}
 image.onclick=()=>cpMedia.zoom(src(r))
 const label=el(card,'label',(r.Favorita==='Sí'?'★ ':'')+(r.Título||'Seleccionar')),pick=el(label,'input');pick.type='checkbox';pick.checked=selected.has(r);pick.onchange=()=>pick.checked?selected.add(r):selected.delete(r)
 btn(card,'Descargar',async()=>{try{let response=await fetch(await cpMedia.signed(src(r),'full'));if(!response.ok)throw Error('No se pudo descargar');let blob=await response.blob(),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(r.Título||'Imagen')+'.'+blob.type.split('/')[1];a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}catch(e){error(e)}})
 if(editMode){
 btn(card,'Retrato',()=>crop(r).catch(error))
 for(let [t,j] of [['←',-1],['→',1]])btn(card,t,()=>{let i=rows.indexOf(r);if(rows[i+j]){rows.splice(i,1);rows.splice(i+j,0,r);gallery()}})
 btn(card,'Papelera',()=>{meta(r).trash=true;selected.clear();gallery()})
 }
 if(editMode||typeof r!=='string'){
 let d=details(card,'Detalles',focus===r),obj=typeof r==='string'?{id:newId(),src:r}:r
 form(d,'Imagen',obj,photo,()=>{if(obj!==r){rows[rows.indexOf(r)]=obj;if(selected.delete(r))selected.add(obj);r=obj}},()=>gallery(r))
 }
 }
}
async function upload(input){let owner=editableDraft(),files=[...input.files];input.value='';if(!owner)return;busy++
 try{for(let f of files){const data=await readImage(f);if(owner!==editableDraft())return;if(data)owner.gallery.push({id:newId(),src:data,...(album?{'Álbum':album}:{})})}}catch(e){error(e)}finally{busy--;if(owner===editableDraft())gallery()}}
function scales(){
 for(let i of bookContainer.querySelectorAll('.personality-slider,.emotion-slider')){
 let prop=i.dataset.trait,k=prop||i.id.replace('-','_'),v=prop?c.personality[k]:c[k]
 let row=i.closest('.personality-trait,.emotion-item');if(!row)continue
 let val=el(row,'small','', 'axscale');val.textContent=has(v)?v:'Sin definir'
 i.oninput=()=>{val.textContent=i.value;i.style.opacity=1;if(prop)c.personality[k]=+i.value;else c[k]=+i.value}
 i.style.opacity=has(v)?1:.3
 if(!prop&&!has(v))id(i.id.slice(8)+'-value').textContent='—'
 if(editMode){let b=btn(row,'×',()=>{if(prop)delete c.personality[k];else c[k]=null;val.textContent='Sin definir';i.style.opacity=.3;if(!prop)id(i.id.slice(8)+'-value').textContent='—'});b.className='axscale';b.title='Dejar sin definir'}
 }
}
function find(){
 let input=id('axsearch'),q=input.value.trim().toLowerCase();if(!q)return
 let hits=[...bookContainer.querySelectorAll('.book-page summary,.book-page label,.book-page .editable,.book-page h3,.book-page input,.book-page textarea,.book-page span')].filter(x=>!x.closest('.cp-conceal,[hidden],.hidden')&&((x.value||'')+' '+x.textContent).toLowerCase().includes(q))
 if(!hits.length)return error('Sin coincidencias visibles.')
 let target=hits[(+input.dataset.i||0)%hits.length];input.dataset.i=(+input.dataset.i||0)+1
 showPage(+target.closest('.book-page').id.slice(5))
 for(let x=target;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true
 target.scrollIntoView({block:'center'});target.animate([{backgroundColor:'#f4cc72'},{backgroundColor:'transparent'}],1700)
}
function basic(){
 for(let e of bookContainer.querySelectorAll('.axaux'))e.remove()
 for(let k of ['height','weight','race']){
 let old=id('character-'+k),v=old.textContent,units=k==='height'?['cm','m','pies']:['kg','g','lb'],match=/^(\d+(?:[.,]\d+)?)\s*(cm|m|pies|kg|g|lb)?$/i.exec(v.trim())
 old.hidden=false
 if(!editMode)continue
 let row=el(old.parentNode,'div',null,'axaux axhost axrow')
 if(k==='race'){
 old.hidden=true;let i=el(row,'input');i.value=v;i.placeholder='Elegí o escribí una especie';let dl=el(row,'datalist');dl.id='axspecies';for(let x of new Set(characters.map(o=>o.race).filter(Boolean)))dl.append(new Option(x,x));i.setAttribute('list',dl.id);i.oninput=()=>old.textContent=i.value
 }else if(!v||match){
 old.hidden=true;let i=el(row,'input');i.type='number';i.step='any';i.value=match?.[1].replace(',','.')||'';i.placeholder=k==='height'?'Estatura':'Peso'
 let u=el(row,'select');for(let x of units)u.add(new Option(x,x));u.value=match?.[2]?.toLowerCase()||units[0]
 i.oninput=u.onchange=()=>old.textContent=i.value?i.value+' '+u.value:''
 btn(row,'Texto libre',()=>{old.hidden=false;row.remove();old.focus()})
 }
 }
 for(let e of bookContainer.querySelectorAll('.info-item .editable')){
 let item=e.closest('.info-item');if(e.id!=='character-location')item.hidden=!editMode&&!e.textContent.trim()
 }
 const state=id('state-alias')
 if(state){state.parentElement.hidden=!state.value;state.parentElement.title='Alias anterior. Los nuevos se registran en Identidad.'}
 const original=id('character-speaking-tempo')
 if(original&&!original.textContent.trim()){original.closest('.info-item').hidden=true;id('character-speaking-rhythm').closest('.info-item').querySelector('.info-label').textContent='Ritmo y tempo'}
 else if(original)id('character-speaking-rhythm').closest('.info-item').querySelector('.info-label').textContent='Ritmo al hablar'
}

function paint(character){
 c=character;links=[];users=[];album='';selected.clear()
 bookContainer.querySelectorAll('.axmount,.axscale').forEach(x=>x.remove())
 const search=id('axsearch');search.value='';search.oninput=()=>search.dataset.i=0;search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();find()}};id('axgo').onclick=find
 for(let [k,p] of cpSections){
 if(c.cp_blocked?.includes(k))continue
 let page=id('page-'+p),wide=[3,6,7,8].includes(p),h=page.querySelectorAll(wide?'h2':'h3')[cpSections.filter(x=>x[1]===p).findIndex(x=>x[0]===k)]
 if(!h)continue
 let host=el(wide?page.querySelector('.info-section'):h.closest('.family-bonds-section')||h.parentElement,'div',null,'axmount axhost')
 if(k==='elements'){el(host,'div').id='ax-affinity';affinities()}
 if(k==='traits'&&editMode)el(host,'small','Las escalas originales se conservan. Abajo podés puntuar cada dimensión por separado de 0 a 100.')
 for(let [group,title,s] of schema)if(group===k)section(host,k,title,s)
 section(host,k,'+Campos propios','Nombre|Formato:Texto/Párrafo/Número/Porcentaje/Fecha/Color/Imagen/Personajes/Lista/Decisión/Opción/Opciones')
 }
 basic();scales();skills();gallery()
 if(!c.cp_preview)cpRead('links').then(({data})=>{if(c!==character)return;links=data||[];for(let i of bookContainer.querySelectorAll('.axref'))i.fill()}).catch(error)
 if(editMode)cpDirectory().then(u=>{if(c===character){users=u;for(let i of bookContainer.querySelectorAll('.axusers'))i.fill()}}).catch(error)
}
async function pack(patch){
 async function visit(obj){if(!obj||typeof obj!=='object')return;for(let [k,v] of Object.entries(obj)){if(cpMedia.legacy(v))obj[k]=await cpMedia.store(v);else if(typeof v==='object')await visit(v)}}
 for(let [k,v] of Object.entries(patch))if(k.endsWith('_data')||k==='unique_skills'||k==='gallery')await visit(v)
}
return {paint,addSkill,upload,pack,get busy(){return busy}}
})()

window.atlas=atlas;
