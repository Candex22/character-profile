// Los controles reflejan la proyección de Supabase. Las decisiones de lectura son del servidor.
const cpDialog = document.getElementById('cp-dialog');
const cpRoles = document.getElementById('cp-roles');
const cpConfig = document.getElementById('cp-config');
const cpPreview = document.getElementById('cp-preview');
const cpStatus = document.getElementById('cp-status');
const cpSections = [["personal",1,"Información personal"],
    ["appearance",1,"Apariencia física"],
    ["voice",1,"Voz"],
    ["core",2,"Núcleo interno"],
    ["emotions",2,"Espectro emocional"],
    ["triggers",2,"Gatillos emocionales"],
    ["traits",3,"Rasgos de personalidad"],
    ["family",4,"Contexto familiar general"],
    ["bonds",4,"Vínculos individuales"],
    ["mana",5,"Tipo de maná"],
    ["warrior",5,"Tipo de guerrero"],
    ["elements",5,"Elementos"],
    ["unique",6,"Habilidades únicas"],
    ["story",7,"Historia"],
    ["gallery",8,"Galería"]];
const cpPages = ['Información','Personalidad','Rasgos','Relaciones','Habilidades','Habilidades únicas','Historia','Galería'];
const cpModes = {inherit:'Heredar',public:'Público',og:'OGuser y superiores',mod:'Moderador y Admin',
    admin:'Admin',private:'Privado',custom:'Personalizado'};

function cpRead(mode, owner=null, ids=null, as=null) {
    return supabaseClient.rpc('cp_read', {p_mode:mode,p_owner:owner,p_ids:ids?.map(String) ?? null,p_as:as});
}

// cp_read devuelve SETOF jsonb. Aceptar una sola ficha, nunca una lista ambigua.
async function cpDetail(id, owner, as = null) {
    const { data, error } = await cpRead('detail',owner,[id],as);
    if (error) throw error;
    const row = Array.isArray(data) && data.length === 1 ? data[0] : data;
    if (!row || Array.isArray(row) || String(row.id) !== String(id) ||
        !row.user_id || (owner != null && row.user_id !== owner)) {
        throw Error('No se recibió una ficha válida para esta biblioteca.');
    }
    return {data:row};
}

function cpNode(tag, text, parent) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (parent) parent.append(el);
    return el;
}

function cpButton(text, parent, action) {
    const b = cpNode('button',text,parent);
    b.type = 'button';
    b.onclick = action;
    return b;
}

async function cpDirectory() {
    const {data,error} = await supabaseClient.rpc('cp_directory');
    if (error) throw error;
    return data || [];
}

async function cpRefreshRole() {
    cpRoles.classList.add('hidden');
    const actor = currentUser?.id;
    if (!actor) return;
    try {
        const users = await cpDirectory();
        if (actor === currentUser?.id && users.some(u=>u.account===actor && u.role_name==='Admin')) {
            cpRoles.classList.remove('hidden');
        }
    } catch { showNotification('No se pudo cargar el directorio. Revisá la instalación de privacidad.', 'error'); }
}

async function cpPanel(title, build) {
    const actor = currentUser?.id, version = navigationVersion;
    if (!actor || saving) return;
    try {
        const users = await cpDirectory();
        if (currentUser?.id !== actor || version !== navigationVersion || saving) return;
        cpDialog.replaceChildren();
        cpDialog.setAttribute('aria-label',title);
        const header = cpNode('div',null,cpDialog);
        header.className = 'cp-row';
        cpNode('h2',title,header);
        cpButton('Cerrar',header,()=>cpDialog.close()).className='cp-close';
        build(users,actor);
        cpDialog.showModal();
    } catch (error) { showNotification(error.message,'error'); }
}

cpRoles.onclick = () => cpPanel('Gestión de roles',(users,actor)=>{
    if (!users.some(u=>u.account===actor && u.role_name==='Admin')) throw Error('Acceso exclusivo de Admin');
    cpNode('p','Los tres Admin se gestionan en la base. La rotación de Moderador es manual.',cpDialog);
    users.forEach(user=>{
        const row = cpNode('div',null,cpDialog);
        row.className = 'cp-row';
        cpNode('strong',user.username,row);
        if (user.role_name === 'Admin') return cpNode('span','Admin fijo',row);
        const select = cpNode('select',null,row);
        select.setAttribute('aria-label','Rol de '+user.username);
        for (const role of ['Moderador','OGuser','User']) select.add(new Option(role,role));
        select.value = user.role_name;
        const status = cpNode('small','',row);
        const save = cpButton('Aplicar',row,async()=>{
            save.disabled = select.disabled = true;
            try {
                const {error} = await supabaseClient.rpc('cp_set_role',{p_account:user.account,p_role:select.value});
                if (error) throw error;
                user.role_name = select.value;
                status.textContent = 'Guardado';
            } catch (e) { status.textContent = e.message; select.value = user.role_name; }
            finally { save.disabled = select.disabled = false; }
        });
        select.onchange = ()=>status.textContent='';
    });
});

function cpPaint(character) {
    const owner = canEdit(openedCharacter);
    cpConfig.hidden = !owner;
    cpPreview.hidden = !character.cp_preview && (!owner || editMode);
    cpPreview.textContent = character.cp_preview ? 'Volver a mi ficha' : 'Ver como';
    cpStatus.textContent = character.cp_preview ? 'Vista de '+character.cp_preview :
        character.cp_marked?.includes('all') ? 'Ficha restringida' : '';
    bookContainer.querySelectorAll('.cp-label,.cp-locked').forEach(n=>n.remove());
    bookContainer.querySelectorAll('.cp-conceal').forEach(n=>n.classList.remove('cp-conceal'));
    if (character.cp_preview) bookContainer.querySelectorAll('.bond-title-link').forEach(a=>{
        a.replaceWith(document.createTextNode(a.textContent));
    });
    const rules = character.cp_visibility || {};
    cpPages.forEach((_,index)=>{
        const p = index+1;
        const pageEl = document.getElementById('page-'+p);
        const keys = cpSections.filter(s=>s[1]===p);
        const headings = pageEl.querySelectorAll([3,6,7,8].includes(p)?'h2':'h3');
        // Ante una estructura desconocida, no presentar valores por defecto como reales.
        if (headings.length !== keys.length) {
            if (character.cp_blocked?.length) {
                pageEl.querySelector('.info-section').classList.add('cp-conceal');
                cpNode('div','CLASIFICADO',pageEl).className='cp-locked';
            }
            return;
        }
        keys.forEach(([key],i)=>{
            const h = headings[i];
            const box = h.closest('.family-bonds-section') || h.parentElement;
            const rule = rules[key] || rules['p'+p] || rules.all;
            if (character.cp_blocked?.includes(key)) {
                const container = [3,6,7,8].includes(p)?pageEl.querySelector('.info-section'):box;
                const mask = cpNode('div',h.textContent.trim()+' · CLASIFICADO');
                mask.className='cp-locked';
                container.before(mask);
                container.classList.add('cp-conceal');
            } else if (owner) {
                const b = cpButton(rule && rule.mode!=='public'?cpModes[rule.mode]:'Público',h,()=>cpPrivacy(key));
                b.className='cp-label';
                b.dataset.access = rule?.mode || 'public';
                b.setAttribute('aria-label', 'Privacidad de '+h.firstChild.textContent.trim()+': '+b.textContent);
            } else if (character.cp_marked?.includes(key)) {
                cpNode('span','Restringido',h).className='cp-label';
            }
        });
    });
}

cpConfig.onclick = ()=>cpPrivacy('p'+currentPage);
function cpPrivacy(initial) {
    if (!canEdit(openedCharacter)) return;
    cpPanel('Privacidad',(users,actor)=>{
        const source = draft || openedCharacter;
        const rules = structuredClone(source.cp_visibility || {});
        const scope = cpNode('select',null,cpDialog);
        scope.setAttribute('aria-label','Categoría');
        scope.add(new Option('Ficha completa','all'));
        cpPages.forEach((name,i)=>{
            scope.add(new Option('Página '+(i+1)+' · '+name,'p'+(i+1)));
            for (const [k,p,n] of cpSections) if (p===i+1) scope.add(new Option('↳ '+n,k));
        });
        scope.add(new Option('Estado vital (hereda de Rasgos)','life'));scope.value=initial;
        const mode = cpNode('select',null,cpDialog);
        mode.setAttribute('aria-label','Visibilidad');
        const list = cpNode('div',null,cpDialog);
        const info = cpNode('p','',cpDialog);
        const ownRole = users.find(u=>u.account===actor)?.role_name;
        const required = u=>u.account===actor || u.role_name==='Admin' ||
            (u.role_name==='Moderador' && ['OGuser','User'].includes(ownRole));
        cpNode('p','Acceso obligatorio: '+users.filter(required).map(u=>u.username).join(', '),cpDialog);
        function draw() {
            const k=scope.value;
            mode.replaceChildren();
            for (const [id,label] of Object.entries(cpModes)) {
                if (k!=='all' || id!=='inherit') mode.add(new Option(label,id));
            }
            mode.value=rules[k]?.mode || (k==='all'?'public':'inherit');
            list.replaceChildren();
            if (mode.value==='custom') users.filter(u=>!required(u)).forEach(u=>{
                const label=cpNode('label',null,list);
                const box=cpNode('input',null,label);
                box.type='checkbox';
                box.checked=rules[k].users?.includes(u.account) || false;
                label.append(' '+u.username+' · '+u.role_name);
                box.onchange=()=>{
                    const ids=new Set(rules[k].users);
                    if (box.checked) ids.add(u.account); else ids.delete(u.account);
                    rules[k].users=[...ids];
                };
            });
            info.textContent='La ficha completa limita el acceso a todas las páginas. Dentro de ella, la categoría prevalece sobre la página. Al aplicar, guardá la ficha para confirmar.';
        }
        mode.onchange=()=>{
            if (mode.value==='inherit') delete rules[scope.value];
            else rules[scope.value]={mode:mode.value,users:[]};
            draw();
        };
        scope.onchange=draw;
        draw();
        cpButton('Aplicar al borrador',cpDialog,()=>{
            if (!editMode) setEditMode(true);
            if (!editableDraft()) return;
            draft.cp_visibility=rules;
            cpPaint(draft);
            cpDialog.close();
            showNotification('Privacidad en borrador. Guardá la ficha para confirmar.');
        }).className='cp-primary';
    });
}

cpPreview.onclick=()=>{
    if (openedCharacter?.cp_preview) return loadCharacterDetails(currentCharacterId,currentUser.id);
    if (editMode || !canEdit(openedCharacter)) return;
    cpPanel('Ver como',(users,actor)=>{
        cpNode('p','Vista de la última versión guardada.',cpDialog);
        const source = openedCharacter;
        for (const u of users.filter(u=>u.account!==actor)) {
            const button=cpButton(u.username+' · '+u.role_name,cpDialog,async()=>{
                button.disabled=true;
                try {
                    const {data,error}=await cpDetail(source.id,actor,u.account);
                    if (error) throw error;
                    if (!cpDialog.open || source!==openedCharacter || editMode || actor!==currentUser?.id) return;
                    if (data.cp_hidden) {
                        cpDialog.querySelector('p').textContent=u.username+' solo ve una silueta y el rótulo CLASIFICADO.';
                        return;
                    }
                    const page=currentPage;
                    cpDialog.close();
                    openBook(source.id,{...data,cp_preview:u.username || 'Usuario'});
                    showPage(page);
                } catch(e) { showNotification(e.message,'error'); }
                finally { button.disabled=false; }
            });
        }
    });
};

