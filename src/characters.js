// ---------- Cargar desde Supabase ----------

async function loadCharacters() {
    try {
        const owner = viewingUserId;
        if (!owner) return;
        window.organizer?.reset();
        characters = [];
        renderCharacterCircles();

        const { data, error } = window.organizer ? await window.organizer.library(owner) : owner === currentUser?.id
            ? await supabaseClient.from('characters')
                .select('id,user_id,name,folder_id,order_index,personality').eq('user_id',owner)
            : await cpRead('list', owner);
        if (owner !== viewingUserId) return;

        if (error) throw error;

        characters = (data || []).filter(c => c.user_id === owner);
        currentFolderId = null;
        updateFolderBreadcrumb();
        await loadFolders();
        renderCharacterCircles();
        if(owner===currentUser?.id) setTimeout(()=>cpMedia.migrate(owner),5000);
    } catch (error) {
        showNotification(`Error al cargar personajes: ${error.message}`, 'error');
    }
}

async function loadCharacterDetails(characterId, owner = null) {
    const version = ++navigationVersion;
    const library = viewingUserId;
    try {
        const actor = currentUser?.id;
        if (!actor) return;
        const mine = owner === actor && library === actor;
        const { data, error } = mine
            ? await supabaseClient.from('characters').select('*')
                .eq('id',characterId).eq('user_id',actor).single()
            : await cpDetail(characterId,owner);
        if (currentUser?.id !== actor) return;
        if (version !== navigationVersion || library !== viewingUserId) return;
        if (error || !data || data.cp_deleted_at) throw error || new Error('Ficha no encontrada');
        if (String(data.id) !== String(characterId) || !data.user_id ||
            (owner != null && data.user_id !== owner)) throw Error('La ficha no coincide con la biblioteca.');
        if (data.cp_hidden) return showNotification('Ficha clasificada');
        if (!mine && owner === library) {
            const summary = characters.find(c => c.id === characterId);
            if (summary && visibleLife(summary) !== visibleLife(data)) {
                summary.personality = { cp_life: visibleLife(data) };
                renderCharacterCircles();
            }
        }
        openBook(characterId, data);
    } catch (error) {
        if (version === navigationVersion && library === viewingUserId) {
            showNotification(`No se pudo abrir la ficha: ${error.message}`, 'error');
        }
    }
}

// ---------- Crear personaje ----------

function showAddCharacterDialog() {
    addCharacterDialog.classList.remove('hidden');
    document.getElementById('new-character-name').value = '';
    newCharacterImageInput.value = '';
    newCharacterImagePreview.src = '/api/placeholder/150/150';
}

function hideAddCharacterDialog() {
    addCharacterDialog.classList.add('hidden');
}

async function addNewCharacter(e) {
    e.preventDefault();

    if (pendingImages) {
        showNotification('Esperá a que termine de cargar la imagen.', 'error');
        return;
    }
    if (!currentUser || viewingUserId !== currentUser.id) {
        showNotification('Debes iniciar sesión para crear personajes', 'error');
        return;
    }

    const name = document.getElementById('new-character-name').value.trim();
    if (!name) {
        showNotification('Por favor, introduce un nombre para el personaje', 'error');
        return;
    }

    try {
        const defaultPersonality = {};
        const nextOrderIndex = characters.filter(c => (c.folder_id || null) === (currentFolderId || null)).length;

        const newCharacter = {
            user_id: currentUser.id,
            name,
            image: selectedImage(newCharacterImagePreview),
            personality: defaultPersonality, mana_control:null,emotion_anger:null,emotion_joy:null,emotion_fear:null,emotion_sadness:null,emotion_surprise:null,emotion_disgust:null,
            gallery: [],
            folder_id: currentFolderId,
            order_index: nextOrderIndex
        };

        await cpMedia.pack(newCharacter);
        if(currentUser?.id!==newCharacter.user_id)return;
        const { data, error } = await supabaseClient
            .from('characters')
            .insert([newCharacter])
            .select();

        if (error) { console.error("Error detallado:", error); throw error; }

        if (viewingUserId !== newCharacter.user_id) return;
        const newCharacterId = data[0].id; window.organizer?.clear();
        characters.push({ id: newCharacterId, user_id: currentUser.id, name,
            updated_at:data[0].created_at, image: newCharacter.image, folder_id: currentFolderId, order_index: nextOrderIndex });
        renderFolders();
        renderCharacterCircles();
        hideAddCharacterDialog();
        openBook(newCharacterId, data[0]);
        setEditMode(true);

        showNotification('Personaje creado con éxito');
    } catch (error) {
        console.error("Error completo:", error);
        showNotification(`Error al crear el personaje: ${error.message}`, 'error');
    }
}

// ---------- Guardar personaje ----------

function cpCollect(source) {
    const character = structuredClone(source);
    character.name       = document.getElementById('character-name').textContent;
    character.age        = document.getElementById('character-age').textContent;
    character.birthday   = document.getElementById('character-birthday').textContent;
    character.occupation = document.getElementById('character-occupation').textContent;
    character.race       = document.getElementById('character-race').textContent;
    character.origin     = document.getElementById('character-origin').textContent;
    character.location   = document.getElementById('character-location').textContent;

    // Apariencia física
    character.face               = document.getElementById('character-face').textContent;
    character.height             = document.getElementById('character-height').textContent;
    character.weight             = document.getElementById('character-weight').textContent;
    character.hair_color         = document.getElementById('character-hair-color').textContent;
    character.hair_style         = document.getElementById('character-hair-style').textContent;
    character.facial_decorations = document.getElementById('character-facial-decorations').textContent;
    character.skin               = document.getElementById('character-skin').textContent;
    character.scars              = document.getElementById('character-scars').textContent;
    character.tattoos            = document.getElementById('character-tattoos').textContent;
    character.piercings          = document.getElementById('character-piercings').textContent;
    character.birthmarks         = document.getElementById('character-birthmarks').textContent;

    // Voz
    character.voice           = document.getElementById('character-voice').textContent;
    character.speaking_style  = document.getElementById('character-speaking-style').textContent;
    character.speaking_rhythm = document.getElementById('character-speaking-rhythm').textContent;
    character.speaking_tempo  = document.getElementById('character-speaking-tempo').textContent;
    character.pronunciation   = document.getElementById('character-pronunciation').textContent;
    character.accent          = document.getElementById('character-accent').textContent;

    // Núcleo interno
    character.primary_need  = document.getElementById('primary-need').textContent;
    character.root_belief   = document.getElementById('root-belief').textContent;
    character.greatest_fear = document.getElementById('greatest-fear').textContent;
    character.priorities    = document.getElementById('character-priorities').textContent;

    // Espectro emocional
    const emotions = ['anger', 'joy', 'fear', 'sadness', 'surprise', 'disgust'];
    emotions.forEach(e => {
        if(!window.atlas)character[`emotion_${e}`]    = parseInt(document.getElementById(`emotion-${e}`).value);
        character[`${e}_expression`] = document.getElementById(`${e}-expression`).textContent;
    });

    // Gatillos emocionales
    character.trigger_red    = document.getElementById('trigger-red').textContent;
    character.trigger_yellow = document.getElementById('trigger-yellow').textContent;
    character.trigger_green  = document.getElementById('trigger-green').textContent;

    // Página 3: Rasgos (sliders)
    const personality = { ...character.personality };
    document.querySelectorAll('.personality-slider').forEach(slider => {
        if(!window.atlas)personality[slider.getAttribute('data-trait')] = parseInt(slider.value);
    });
    character.personality = personality;

    // Página 4: Vínculos familiares — datos generales
    character.family_climate        = document.getElementById('family-climate').textContent;
    character.family_disappointment = document.getElementById('family-disappointment').textContent;
    character.family_pride          = document.getElementById('family-pride').textContent;

    collectSkillsData(character);

    // Página 7: Historia
    character.story = document.getElementById('character-story').textContent;


    return character;
}
// Los campos de la ficha guardan referencias estables, nunca URLs firmadas.
window.cpMedia = (() => {
    const bucket = () => supabaseClient.storage.from('cp-portraits');
    const known = new Set();
    const active = new WeakMap();
    const isRef = ref => /^cpmedia:[a-f0-9-]{36}\/[a-f0-9]{64}$/.test(ref || '');
    const legacy = src => typeof src === 'string' && src.startsWith('data:image/');
    const placeholder = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#e8dff5"/><circle cx="50" cy="36" r="18" fill="#9c83bd"/><path d="M10 100Q15 57 50 60Q85 57 90 100" fill="#9c83bd"/></svg>');
    async function signed(ref, size) {
        if (!isRef(ref)) return ref || placeholder;
        const { data, error } = await bucket().createSignedUrl(ref.slice(8) + '/' + size, 600);
        if (error) throw error;
        return data.signedUrl;
    }
    const lazy = new IntersectionObserver(entries => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            lazy.unobserve(e.target);
            active.get(e.target)?.();
        }
    }, {rootMargin:'160px'});
    function show(img, ref, small = false) {
        lazy.unobserve(img);
        active.delete(img);
        img.src = isRef(ref) ? placeholder : ref || placeholder;
        if (!isRef(ref)) return;
        const actor = currentUser?.id;
        const load = async () => {
            try {
                const url = await signed(ref,small?'thumb':'full');
                if (active.get(img)===load && currentUser?.id===actor) img.src=url;
            } catch {
                if (active.get(img)===load) img.title='Imagen no disponible. Volvé a abrir la ficha.';
            }
        };
        active.set(img,load);
        if (small) lazy.observe(img); else load();
    }
    async function zoom(ref) {
        const id=currentCharacterId;
        try {
            const url=await signed(ref,'full');
            if (id===currentCharacterId && !editMode && ref) openLightbox(url);
        } catch { showNotification('No se pudo abrir la imagen original.', 'error'); }
    }
    async function upload(path,blob) {
        const {error}=await bucket().upload(path,blob,{upsert:false,contentType:blob.type,cacheControl:'3600'});
        if (!error) return;
        if (Number(error.statusCode)===409 || /already exists|duplicate/i.test(error.message)) {
            const check=await bucket().createSignedUrl(path,60);
            if (!check.error) return;
        }
        throw error;
    }
    async function store(src) {
        if (!legacy(src)) return src;
        const actor=currentUser.id;
        const blob=await (await fetch(src)).blob();
        if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(blob.type) || blob.size>26214400)
            throw Error('Elegí una imagen JPG, PNG, WebP, GIF o AVIF de hasta 25 MB.');
        const bytes=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
        const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
        const path=actor+'/'+hash;
        if (!known.has(path)) {
            const bitmap=await createImageBitmap(blob);
            const scale=Math.min(1,360/Math.max(bitmap.width,bitmap.height));
            const canvas=document.createElement('canvas');
            canvas.width=Math.max(1,Math.round(bitmap.width*scale));
            canvas.height=Math.max(1,Math.round(bitmap.height*scale));
            canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
            bitmap.close();
            const thumb=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.84));
            if (!thumb || actor!==currentUser?.id) throw Error('No se pudo generar la miniatura.');
            await upload(path+'/full',blob);
            await upload(path+'/thumb',thumb);
            known.add(path);
        }
        return 'cpmedia:'+path;
    }
    async function pack(patch) {
        if (legacy(patch.image)) patch.image=await store(patch.image);
        if (Array.isArray(patch.gallery)) {
            const refs=[];
            for (const item of patch.gallery) refs.push(await store(item));
            patch.gallery=refs;
        }
        return patch;
    }
    const started=new Set();
    async function migrate(actor) {
        if(!actor || actor!==currentUser?.id || started.has(actor) || navigator.connection?.saveData)return;
        started.add(actor);
        try{
            const {data:ids,error}=await supabaseClient.rpc('cp_pending_media');
            if(error)throw error;
            let failures=0;
            for(const id of ids||[]){
                if(currentUser?.id!==actor)break;
                if(currentCharacterId===id)continue;
                await new Promise(resolve=>setTimeout(resolve,350));
                try{
                    const {data,error}=await supabaseClient.from('characters').select('image,gallery').eq('id',id).eq('user_id',actor).is('cp_deleted_at',null).maybeSingle();
                    if(error)throw error;
                    if(!data||currentUser?.id!==actor)continue;
                    const refs=await pack(data);
                    if(currentCharacterId===id||currentUser?.id!==actor)continue;
                    const {data:ok,error:err}=await supabaseClient.rpc('cp_commit_media',{p_id:id,p_image:refs.image,p_gallery:refs.gallery});
                    if(err)throw err;
                    if(ok&&currentUser?.id===actor){
                        const summary=characters.find(c=>c.id===id);
                        if(summary)summary.image=refs.image;
                    }
                    failures=0;
                }catch{ if(++failures>=3)throw Error('Se pospuso la optimización de imágenes. Los originales siguen disponibles.'); }
            }
        }catch(e){started.delete(actor);showNotification(e.message||'Optimización pendiente.','error')}
    }
    return { signed,migrate,show,zoom,store,pack,legacy,isRef };
})();
const cpEditor = (() => {
    const groups = {
        'Identidad':'name age birthday occupation race origin',
        'Estado actual':'cp_state location',
        'Retrato':'image',
        'Apariencia':'face height weight hair_color hair_style facial_decorations skin scars tattoos piercings birthmarks',
        'Voz':'voice speaking_style speaking_rhythm speaking_tempo pronunciation accent',
        'Núcleo interno':'primary_need root_belief greatest_fear priorities',
        'Emociones':'emotion_anger anger_expression emotion_joy joy_expression emotion_fear fear_expression emotion_sadness sadness_expression emotion_surprise surprise_expression emotion_disgust disgust_expression trigger_red trigger_yellow trigger_green',
        'Rasgos y estado vital':'personality',
        'Familia':'family_climate family_disappointment family_pride',
        'Vínculos':'family_bonds',
        'Habilidades':'mana_type mana_control warrior_types elements subelements unique_skills',
        'Historia':'story',
        'Galería':'gallery',
        'Privacidad':'cp_visibility'
    };
    const labels = {name:'Nombre',age:'Edad',birthday:'Nacimiento',race:'Raza',occupation:'Ocupación',origin:'Origen',location:'Ubicación',cp_state:'Situación',story:'Historia',image:'Retrato',gallery:'Galería',personality:'Rasgos y estado vital',cp_life:'Estado vital',scene:'Situación',physical:'Estado físico',availability:'Disponibilidad',mood:'Ánimo',company:'Compañía',event:'Último acontecimiento',goal:'Objetivo',romantic:'Situación sentimental',tagsX:'Etiquetas',hair_color:'Color de pelo',height:'Altura',weight:'Peso',primary_need:'Necesidad',root_belief:'Creencia',greatest_fear:'Temor',priorities:'Prioridades',family_bonds:'Vínculos',cp_visibility:'Privacidad'};
    for(const [k,title] of Object.entries({state:'Estado actual',personal:'Identidad',appearance:'Apariencia',voice:'Voz',core:'Núcleo interno',emotions:'Emociones',triggers:'Emociones',traits:'Rasgos y estado vital',family:'Familia',bonds:'Vínculos',mana:'Habilidades',warrior:'Habilidades',elements:'Habilidades',unique:'Habilidades',story:'Historia',gallery:'Galería'})){
 const field='cp_'+k+'_data';groups[title]=(groups[title]?groups[title]+' ':'')+field;labels[field]=title+' · Detalles'
 }
 const section = new Map(Object.entries(groups).flatMap(([label,fields])=>fields.split(' ').map(k=>[k,label])));
    const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const byId=id=>document.getElementById(id);
    const fail=e=>showNotification(e.message||String(e),'error');
    const attr=k=>labels[k]||k.replaceAll('_',' ');
    let rendered, initial, restored;
    function begin(c,enabled,version) {
        const pick=byId('cp-pick');
        if(pick)pick.hidden=!enabled;
        initial=enabled?structuredClone(c):null;
        rendered=enabled?cpCollect(c):null;
        restored=!!version;
    }
    function changes(){
        const current=cpCollect(draft),patch={};
        for(const [key] of section) {
            // No persistir valores visuales por defecto ni normalizaciones de controles intactos.
            let value=current[key];
            if(rendered&&equal(value,rendered[key])) value=draft[key];
            if(key==='personality'&&rendered){
                value={...draft.personality};
                for(const [trait,v] of Object.entries(current.personality)){
                    if(!equal(v,rendered.personality[trait]))value[trait]=v;
                }
            }
            if(!equal(value,openedCharacter[key]) && value!==undefined &&
                (restored||!initial||!equal(value,initial[key]))) patch[key]=value;
        }
        return patch;
    }
    function groupKeys(keys) {
        const out=new Map();
        for(const key of keys){
            const g=section.get(key);if(!g)continue;
            if(!out.has(g))out.set(g,[]);
            out.get(g).push(key);
        }
        return out;
    }
    function options(parent,sections,preselect=true){
        const boxes=[];
        for(const [name,keys] of sections){
            const label=cpNode('label',null,parent);label.className='cp-check';
            const box=cpNode('input',null,label);box.type='checkbox';box.checked=preselect;
            cpNode('strong',name,label);
            boxes.push([box,keys]);
        }
        return ()=>boxes.flatMap(([box,keys])=>box.checked?keys:[]);
    }
    function pick(){
        if(!editableDraft())return;
        const patch=changes();
        if(!Object.keys(patch).length)return showNotification('No hay cambios pendientes.');
        const dialog=byId('xmodal'),p=byId('xbody');
        byId('xheading').textContent='Guardar por sección';p.replaceChildren();
        cpNode('p','Las secciones sin marcar seguirán en edición.',p);
        const chosen=options(p,groupKeys(Object.keys(patch)));
        cpButton('Guardar selección',p,()=>{
            const keys=chosen();if(!keys.length)return fail(Error('Marcá al menos una sección.'));
            dialog.close();save(keys);
        });
        dialog.showModal();
    }
    async function save(keys=null) {
        const target=editableDraft();
        if(!target)return;
        if(pendingImages||window.atlas?.busy)return fail(Error('Esperá a que terminen de cargar las imágenes.'));
        const pending=changes(), patch={};
        for(const k of keys||Object.keys(pending)){
            if(Object.hasOwn(pending,k)){patch[k]=pending[k];delete pending[k]}
        }
        if(Object.hasOwn(patch,'name')&&!patch.name.trim())return fail(Error('El nombre no puede quedar vacío.'));
        const touched=Object.keys(patch);
        if(!touched.length){
            resetBookState();fillCharacterData(openedCharacter);setEditMode(false);
            return showNotification('Sin cambios pendientes.');
        }
        const actor=currentUser.id,id=target.id,base=openedCharacter;
        saving=true;bookContainer.inert=true;
        try{
            await window.atlas?.pack(patch);await cpMedia.pack(patch);
            if(actor!==currentUser?.id||openedCharacter!==base)return;
            let query=supabaseClient.from('characters').update(patch).eq('id',id).eq('user_id',actor).is('cp_deleted_at',null);
            query=base.updated_at?query.eq('updated_at',base.updated_at):query.is('updated_at',null);
            const {data,error}=await query.select('id,updated_at').maybeSingle();
            if(error)throw error;
            if(!data)throw Error('Otra sesión modificó la ficha. Tu borrador sigue abierto. Revisá la versión actual antes de volver a guardar.');
            if(actor!==currentUser?.id||openedCharacter!==base)return;
            Object.assign(base,patch,{updated_at:data.updated_at});
            const summary=characters.find(c=>c.id===id);
            if(summary)Object.assign(summary,{name:base.name,image:base.image,personality:{cp_life:visibleLife(base)},cp_state:base.cp_state,race:base.race,age:base.age,location:base.location,updated_at:data.updated_at});
            let incomplete=false;
            if(touched.includes('family_bonds')){
                for(const bond of base.family_bonds){
                    if(!pendingReverseBonds.has(bond.id))continue;
                    const ok=await addReciprocalFamilyBond(bond,base,pendingReverseBonds.get(bond.id));
                    if(!ok)incomplete=true;
                }
                pendingReverseBonds.clear();
            }
            if(actor!==currentUser?.id||openedCharacter!==base)return;
            const remaining=Object.keys(pending).length;
            if(remaining){
                const next={...base,...pending};
                editMode=false;fillCharacterData(next);setEditMode(true,next);
            }else{
                resetBookState();fillCharacterData(base);setEditMode(false);
            }
            window.organizer?.saved(base);renderCharacterCircles();
            if(!incomplete)showNotification(remaining?'Selección guardada. Quedan cambios en edición.':'Cambios guardados.');
        }catch(e){fail(e)}
        finally{bookContainer.inert=false;saving=false}
    }
    const pickButton=byId('cp-pick');
    if(pickButton)pickButton.onclick=pick;
    function format(value){
        if(value==null||value==='')return 'Sin dato';
        if(typeof value==='string')return value;
        if(Array.isArray(value))return value.map(format).join(' · ')||'Vacío';
        if(typeof value==='object')return Object.entries(value).map(([k,v])=>attr(k)+': '+format(v)).join('\n');
        return typeof value==='boolean'?(value?'Sí':'No'):String(value);
    }
    function compare(parent,k,old,now) {
        if(equal(old,now))return;
        if(old&&now&&typeof old==='object'&&typeof now==='object'&&!Array.isArray(old)&&!Array.isArray(now)){
            for(const prop of new Set([...Object.keys(old),...Object.keys(now)]))compare(parent,prop,old[prop],now[prop]);
            return;
        }
        const block=cpNode('div',null,parent);block.className='cp-diff';
        cpNode('strong',attr(k),block);
        for(const [tag,v] of [['Versión anterior',old],['Actual',now]]){
            const col=cpNode('div',null,block);
            cpNode('small',tag,col);
            if(k==='image'||k==='gallery'||(typeof v==='string'&&(cpMedia.legacy(v)||cpMedia.isRef(v)))){
                const media=Array.isArray(v)?v:v?[v]:[];
                if(!media.length)cpNode('span','Sin imagen',col);
                media.forEach(ref=>cpMedia.show(cpNode('img',null,col),ref?.src||ref,true));
            }else cpNode('span',format(v).replace(/data:image\/[^\s]+/g,'[imagen]'),col);
        }
    }
    async function history(c,p,row,panel,again){
        const note=cpNode('p','Cargando versiones…',p);
        const owner=currentUser.id;
        const {data,error}=await supabaseClient.from('cp_versions').select('title,slot,saved_at,label,note,protected,editor_id,changed').eq('character_id',c.id).eq('user_id',owner).order('saved_at',{ascending:false});
        const valid=()=>c===openedCharacter&&owner===currentUser?.id&&canEdit(c)&&!editMode&&byId('xmodal').open;
        if(!valid()||!note.isConnected)return;
        if(error){note.textContent=error.message;return}
        note.textContent=data.length?'Historial · 10 versiones automáticas y las protegidas. Cada versión muestra el estado anterior al cambio.':'El historial comienza con tu próxima edición.';
        const users=await cpDirectory().catch(()=>[]);
        if(!valid()||!note.isConnected)return;
        for(const v of data){
            const when=new Date(v.saved_at).toLocaleString('es-AR');
            const editor=users.find(u=>u.account===v.editor_id)?.username||(v.editor_id===owner?'Vos':'Sin registro');
            const title=(v.protected?'🔒 ':'')+(v.label||v.title);
            const r=row(p,title);
            const info=r.querySelector('span');
            cpNode('small',when+' · '+editor,info).className='cp-meta';
            cpNode('small',[...groupKeys(v.changed||[]).keys()].join(' · '),info).className='cp-meta';
            if(v.note)cpNode('small',v.note,info).className='cp-meta';
            const exact=q=>q.eq('character_id',c.id).eq('user_id',owner).eq('slot',v.slot).eq('saved_at',v.saved_at);
            cpButton('Detalles',r,()=>{
                const body=panel('Detalles de la versión');
                const field=(name,type,val,max)=>{
                    const l=cpNode('label',name,body);l.className='cp-version-field';
                    const el=cpNode(type,null,l);el.value=val||'';el.maxLength=max;return el;
                };
                const label=field('Nombre','input',v.label,100),desc=field('Descripción','textarea',v.note,1000);
                const l=cpNode('label',null,body);l.className='cp-check';
                const pin=cpNode('input',null,l);pin.type='checkbox';pin.checked=v.protected;
                cpNode('span','Proteger del reemplazo automático',l);
                cpButton('Guardar detalles',body,async()=>{
                    if(!valid())return;
                    const {error}=await exact(supabaseClient.from('cp_versions').update({label:label.value.trim(),note:desc.value.trim(),protected:pin.checked})).select('slot').single();
                    if(error)return fail(error);
                    if(valid())again();
                });
                cpButton('Volver',body,again);
            });
            cpButton('Comparar',r,async()=>{
                const {data:entry,error}=await exact(supabaseClient.from('cp_versions').select('snapshot')).single();
                if(error)return fail(error);
                if(!valid()||!r.isConnected)return;
                const body=panel(title);
                cpButton('Volver al historial',body,again);
                cpNode('p','Seleccioná qué recuperar. Los vínculos y los permisos actuales se conservan.',body);
                try{
                    const old=normalizeCharacter({...c,...entry.snapshot});
                    const keys=Object.keys(entry.snapshot).filter(k=>section.has(k)&&!['family_bonds','cp_visibility'].includes(k)&&!equal(old[k],c[k]));
                    if(!keys.length){cpNode('p','No hay diferencias recuperables con esta versión.',body);return}
                    const picks=[];
                    for(const [name,fields] of groupKeys(keys)){
                        picks.push(options(body,[[name,fields]],false));
                        for(const k of fields)compare(body,k,old[k],c[k]);
                    }
                    cpButton('Abrir selección como borrador',body,()=>{
                        if(!valid())return;
                        const chosen=picks.flatMap(get=>get());
                        if(!chosen.length)return fail(Error('Elegí una sección para recuperar.'));
                        const next=structuredClone(c);
                        for(const k of chosen)next[k]=old[k];
                        byId('xmodal').close();fillCharacterData(next);setEditMode(true,next);
                        showNotification('Revisá el borrador y elegí Guardar para confirmar.');
                    });
                }catch(e){fail(e)}
            });
        }
    }
    return {begin,save,history};
})();
async function saveCharacter(){return cpEditor.save()}

// ---------- Eliminar personaje ----------

async function deleteCharacter() {
    if (saving || !canEdit(openedCharacter)) {
        showNotification('No tienes permiso para eliminar este personaje', 'error');
        return;
    }

    if (confirm('¿Mover a la papelera? Podés recuperar la ficha desde la biblioteca.')) {
        try {
            saving = true;
            bookContainer.inert = true;
            const { error } = await supabaseClient
                .from('characters')
                .update({cp_deleted_at:new Date().toISOString()})
                .eq('id', currentCharacterId)
                .eq('user_id', currentUser.id)
                .select('id').single();

            if (error) throw error;

            window.organizer?.forget(currentCharacterId);
            characters = characters.filter(c => c.id !== currentCharacterId);
            saving = false;
            resetBookState();
            closeBook();
            renderCharacterCircles();
            window.organizer?.removed();showNotification('Ficha en la papelera');
        } catch (error) {
            showNotification(`Error al eliminar: ${error.message}`, 'error');
        } finally {
            saving = false;
            bookContainer.inert = false;
        }
    }
}

// ---------- Imagen principal ----------

function selectedImage(element) {
    const src = element.getAttribute('src');
    return src?.startsWith('data:image/') ? src : null;
}

async function readImage(file) {
    pendingImages++;
    try {
        return await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reader.onabort = () => reject(new Error('No se pudo leer la imagen.'));
            reader.readAsDataURL(file);
        });
    } catch (error) {
        showNotification(error.message, 'error');
        return null;
    } finally {
        pendingImages--;
    }
}

async function previewImage(input, imgElement) {
    const file = input.files[0];
    if (!file) return;
    const src = await readImage(file);
    if (src && input.files[0] === file) imgElement.src = src;
}

async function updateCharacterImage(file) {
    const character = editableDraft();
    if (!file || !character) return;
    const src = await readImage(file);
    if (!src || character !== editableDraft() || characterImageUpload.files[0] !== file) return;
    character.image = src;
    cpMedia.show(document.getElementById('character-main-image'),src);
}



