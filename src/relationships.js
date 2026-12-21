// Los vínculos antiguos siguen siendo válidos. Solo se amplía el objeto al editarlo.
const vb = id => document.getElementById(id);
const bondKinds = ['Familiar','Romántica','Social','Jerárquica','Política','Conflictiva','Especial','Amistosa','Profesional','Militar','Religiosa','Académica','Rivalidad','Enemistad','Servidumbre','Personalizada'];
const kinLabels = {auto:'Detectar por el vínculo',parent:'Padre o madre',child:'Hijo o hija',sibling:'Hermano o hermana',
    cousin:'Primo o prima',aunt:'Tío o tía',niece:'Sobrino o sobrina',partner:'Cónyuge o pareja',grandparent:'Abuelo o abuela',grandchild:'Nieto o nieta',guardian:'Tutor o tutora',ward:'Persona tutelada',other:'Otro familiar'};
const inverseKin = {cousin:'cousin',aunt:'niece',niece:'aunt',parent:'child',child:'parent',grandparent:'grandchild',grandchild:'grandparent',sibling:'sibling',partner:'partner',guardian:'ward',ward:'guardian'};
const familyFields = {origin:'Filiación',recognition:'Reconocimiento',lineage:'Linaje',inherit:'Herencia',succession:'Sucesión',rank:'Orden sucesorio',delivery:'Parto n.º',position:'Lugar en el parto'};
const romanceFields = {feeling:'Correspondencia',exclusive:'Exclusividad',public:'Reconocimiento público',promise:'Compromiso'};
const bondMetrics = {affinity:'Afinidad',trust:'Confianza',admiration:'Admiración',influence:'Influencia',dependence:'Dependencia',respect:'Respeto',loyalty:'Lealtad',affection:'Afecto',attraction:'Atracción',fear:'Miedo',resentment:'Resentimiento',rivalry:'Rivalidad',protection:'Protección'};
let editingBond = null;
let bondSession = 0;
const roleGroups = {
    Familiar:['Madre','Padre','Hija','Hijo','Hermana','Hermano','Media hermana','Medio hermano','Prima','Primo','Abuela','Abuelo','Nieta','Nieto','Tía','Tío','Sobrina','Sobrino','Tutora','Tutor','Tutelada','Tutelado'],
    Romántica:['Pareja','Esposa','Esposo','Novia','Novio','Expareja','Interés romántico'],
    Social:['Amiga','Amigo','Compañera','Compañero'],
    Jerárquica:['Mentora','Mentor','Aprendiz','Maestra','Maestro'],
    Política:['Aliada','Aliado'],Conflictiva:['Rival','Enemiga','Enemigo'],Especial:['Original','Copia']
};
function rolesOf(b){
    return Array.isArray(b.roles) && b.roles.length ? b.roles : String(b.relationship||'').split(' · ').map(s=>s.trim()).filter(Boolean);
}
function roleKind(role){
    return Object.keys(roleGroups).find(k=>roleGroups[k].includes(role));
}
function setupRoles(id){
    const field=vb(id), menu=field.closest('details'), options=menu.querySelector('.vb-list');
    const search=menu.querySelector('input[type=search]'), add=menu.querySelector('button');
    const summary=menu.querySelector('summary');
    function activateRole(name,first){
        if(id!=='bond-relationship')return;
        const kind=roleKind(name);
        for(const box of vb('vb-categories').querySelectorAll('input')){
            if(first && !editingBond && !vb('vb-categories').dataset.manual && kind)box.checked=false;
            if(box.value===kind)box.checked=true;
        }
    }
    function refresh(){
        const roles=rolesOf({relationship:field.value});
        summary.textContent=roles.join(' · ') || (id==='bond-relationship'?'Elegí uno o varios roles':'Automático · elegir otros roles');
        const query=search.value.trim().toLocaleLowerCase('es');
        options.replaceChildren();
        const custom=roles.filter(r=>!roleKind(r));
        for(const [group,list] of Object.entries({...roleGroups,Otros:custom})){
            const visible=list.filter(r=>r.toLocaleLowerCase('es').includes(query));
            if(!visible.length)continue;
            cpNode('strong',group,options);
            for(const role of visible){
                const label=cpNode('label',null,options);
                const check=cpNode('input',null,label);
                check.type='checkbox';check.value=role;check.checked=roles.includes(role);label.append(role);
                check.onchange=()=>{
                    const selected=rolesOf({relationship:field.value});
                    field.value=(check.checked?[...selected,role]:selected.filter(r=>r!==role)).join(' · ');
                    summary.textContent=field.value || (id==='bond-relationship'?'Elegí uno o varios roles':'Automático · elegir otros roles');
                    if(check.checked)activateRole(role,!selected.length);
                    syncBondFields();
                };
            }
        }
        add.disabled=!query || query.includes(' · ') || roles.some(r=>r.toLowerCase()===query);
    }
    add.onclick=()=>{
        const value=search.value.trim();
        const name=Object.values(roleGroups).flat().find(r=>r.toLowerCase()===value.toLowerCase())||value;
        field.value=[field.value,name].filter(Boolean).join(' · ');
        activateRole(name,rolesOf({relationship:field.value}).length===1);
        search.value='';refresh();syncBondFields();
    };
    search.oninput=refresh;
    search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add.click();}};
    menu.querySelector('.vb-done').onclick=()=>{menu.open=false;summary.focus();};
    field.resetRoles=value=>{field.value=value;menu.open=false;search.value='';refresh();};
}
function inverseRoles(b){
    const labels=rolesOf(b).map(role=>{
        if(role==='Pareja')return role;
        const type=inferKin(role);
        if(type==='sibling' && /^medi/i.test(role))return 'Medio hermano o media hermana';
        return kinLabels[inverseKin[type]] || role;
    });
    if(labels.length===1 && b.family?.kin && b.family.kin!=='auto')return kinLabels[inverseKin[kinOf(b)]] || labels[0];
    return [...new Set(labels)].join(' · ');
}
function inferKin(label) {
    if(String(label).includes(' · ')){
        const types=String(label).split(' · ').map(inferKin);
        return types.find(t=>!['other','partner'].includes(t)) || (types.includes('partner')?'partner':'other');
    }
    const text = String(label || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const rules = {parent:/^(madre|padre|mama|papa|progenitor[a]?)\b/,child:/^(hij[oa]|descendiente directo)\b/,
        cousin:/^prim[oa]\b/,aunt:/^ti[oa]\b/,niece:/^sobrin[oa]\b/,sibling:/^(medi[oa] )?herman[oa]\b/,partner:/^(conyuge|pareja|espos[oa]|marido|mujer casada)\b/,
        grandparent:/^abuel[oa]\b/,grandchild:/^niet[oa]\b/,guardian:/^tutor(a)?\b/,ward:/^(pupilo|pupila|tutelado|tutelada|persona tutelada)\b/};
    return Object.keys(rules).find(key=>rules[key].test(text)) || 'other';
}
function kinOf(b) {
    const value=b.family?.kin;
    return value && value!=='auto' && Object.hasOwn(kinLabels,value) ? value : inferKin(b.relationship);
}
function kindsOf(b) {
    if (Array.isArray(b.categories) && b.categories.length) return b.categories;
    const roles=rolesOf(b);
    if(roles.length>1)return [...new Set(roles.flatMap(relationship=>kindsOf({relationship})))];
    if(b.relationship==='Cónyuge o pareja')return ['Romántica'];
    if(roleKind(b.relationship))return [roleKind(b.relationship)];
    if (/^(pareja|expareja|novi[oa]|interés romántico)/i.test(b.relationship)) return ['Romántica'];
    if (/^(amig|rival|enemig|maestr|aliad|clon|copia)/i.test(b.relationship)) {
        return [/^(rival|enemig)/i.test(b.relationship)?'Conflictiva':/^maestr/i.test(b.relationship)?'Jerárquica':
            /^aliad/i.test(b.relationship)?'Política':/^(clon|copia)/i.test(b.relationship)?'Especial':'Social'];
    }
    return ['Familiar'];
}
function vbOptions(id,items) {
    for(const item of items) vb(id).append(new Option(item,item));
}
function setupBondEditor() {
    vbOptions('vb-filter',bondKinds);
    for(const name of bondKinds){
        const label=cpNode('label',null,vb('vb-categories'));
        const check=cpNode('input',null,label);
        check.type='checkbox';check.value=name;label.append(name);
        check.onchange=()=>{vb('vb-categories').dataset.manual='1';syncBondFields();};
    }
    for(const [key,label] of Object.entries(kinLabels)) vb('vb-kin').add(new Option(label,key));
    setupRoles('bond-relationship');
    setupRoles('bond-reverse-relationship');
    vbOptions('vb-states',['Estable','En desarrollo','En crisis','Distanciamiento','Separación','Reconciliación incierta','Reconciliación','Finalizada']);
    vbOptions('vb-origin',['','Biológica','Adoptiva','Mágica','Artificial','Otra']);
    vbOptions('vb-feeling',['','Mutua','Unilateral','Incierta']);
    for (const key of ['recognition','lineage','inherit','succession','exclusive','public']) {
        vbOptions('vb-'+key,['','Sí','No','En disputa']);
    }
    for(const id of ['origin','feeling','recognition','lineage','inherit','succession','exclusive','public']){
        vb('vb-'+id).options[0].text='Sin definir';
    }
    for (const [key,label] of Object.entries(bondMetrics)) {
        const field=cpNode('label',label,vb('vb-metrics'));
        const input=cpNode('input',null,field);
        Object.assign(input,{type:'number',min:'0',max:'10',step:'1',required:false,id:'bond-'+key});
    }
    vb('bond-name').oninput=syncBondFields;
    vb('vb-filter').onchange=()=>renderFamilyBonds((draft || openedCharacter)?.family_bonds || []);
    for(const id of ['vb-kin','vb-reciprocal','bond-relationship']) vb(id).oninput=syncBondFields;
    addFamilyBondDialog.addEventListener('close',()=>{if(addFamilyBondDialog.open)return;bondSession++;editingBond=null;});
}
document.addEventListener('DOMContentLoaded',setupBondEditor);
const selectedKinds = ()=>Array.from(vb('vb-categories').querySelectorAll(':checked'),el=>el.value);
function syncBondFields() {
    const selected=selectedKinds();
    for(const [id,kind] of [['family','Familiar'],['romance','Romántica']]){
        const section=vb('vb-'+id);
        section.hidden=section.disabled=!selected.includes(kind);
    }
    const kin=kinOf({family:{kin:vb('vb-kin').value},relationship:vb('bond-relationship').value});
    const birth=kin==='parent'||kin==='child';
    vb('vb-birth').hidden=!birth;
    for(const key of ['delivery','position'])vb('vb-'+key).disabled=!birth;
    vb('vb-birth-title').textContent='Nacimiento de '+(kin==='parent'?(draft?.name||'este personaje'):(vb('bond-name').value||'la persona vinculada'));
    vb('vb-subject').textContent=kin==='parent'?'Los derechos corresponden al personaje de la ficha.':
        kin==='child'?'Los derechos corresponden al hijo o hija que estás vinculando.':'Los derechos se registran desde la perspectiva de esta ficha.';
    vb('vb-reverse-box').hidden=!vb('vb-reciprocal').checked;
    const rev=vb('bond-reverse-relationship');
    if(!rev.value)rev.closest('details').querySelector('summary').textContent='Automático · '+(inverseRoles({relationship:vb('bond-relationship').value,family:{kin:vb('vb-kin').value}})||'elegir roles');
}
function handleBondLinkedCharacterChange() {
    const select=vb('bond-linked-character');
    if(select.value) vb('bond-name').value=select.selectedOptions[0].textContent;
    vb('vb-pair').hidden=!select.value || !!editingBond?.linkedCharacterId;
    syncBondFields();
}
async function showAddFamilyBondDialog(event,bond=null) {
    const character=editableDraft();
    if (!character) return;
    const session=++bondSession;
    editingBond=bond;
    newFamilyBondForm.reset();
    delete vb('vb-categories').dataset.manual;
    vb('vb-title').textContent=bond?'Registrar evolución':'Nuevo vínculo';
    const select=vb('bond-linked-character');
    select.replaceChildren(new Option('Solo texto',''));
    select.disabled=!!bond?.linkedCharacterId;
    vb('bond-name').value=bond?.name || '';
    vb('bond-relationship').resetRoles(bond?rolesOf(bond).join(' · '):'');
    vb('bond-reverse-relationship').resetRoles(pendingReverseBonds.get(bond?.id)||'');
    vb('bond-notes').value=bond?.notes || '';
    vb('vb-access').value=bond?.acl?.mode||'';vb('vb-state').value=bond?.state || '';
    vb('vb-kin').value=bond?.family?.kin || 'auto';
    vb('vb-pair').hidden=!pendingReverseBonds.has(bond?.id);
    const acl=vb('vb-access'),reciprocal=vb('vb-reciprocal');reciprocal.checked=!acl.value;reciprocal.disabled=!!acl.value;acl.onchange=()=>{reciprocal.disabled=!!acl.value;if(acl.value)reciprocal.checked=false;syncBondFields()};
    vb('vb-event').placeholder=bond?'Ej. Ruptura o reencuentro':'Ej. Primer encuentro';
    for(const el of vb('vb-categories').querySelectorAll('input')) el.checked=(bond?kindsOf(bond):['Familiar']).includes(el.value);
    for(const key of Object.keys(bondMetrics)) vb('bond-'+key).value=bond?.metrics?.[key] ?? '';
    for(const key of Object.keys(familyFields)) vb('vb-'+key).value=bond?.family?.[key] ?? '';
    for(const key of Object.keys(romanceFields)) vb('vb-'+key).value=bond?.romance?.[key] ?? '';
    if(bond?.linkedCharacterId) select.replaceChildren(new Option(bond.name,bond.linkedCharacterId));
    syncBondFields();
    addFamilyBondDialog.showModal();
    addFamilyBondDialog.scrollTop=0;
    if(select.disabled) return;
    try {
        const {data,error}=await cpRead('links');
        if(error) throw error;
        if(session!==bondSession || character!==editableDraft()) return;
        const list=(data||[]).filter(c=>!c.cp_hidden && String(c.id)!==String(character.id));
        list.sort((a,b)=>String(a.name).localeCompare(String(b.name),'es'));
        for(const c of list) select.add(new Option(c.name,c.id));
    } catch {
        if(session===bondSession) select.options[0].text='Solo texto · No se pudo cargar la lista';
    }
}
function hideAddFamilyBondDialog(){addFamilyBondDialog.close();}
function orderedBondFields(obj) {
    return obj && Object.fromEntries(Object.keys(obj).sort().map(key=>[key,obj[key]]));
}
function bondSnapshot(b) {
    return structuredClone({relationship:b.relationship,state:b.state||'',categories:kindsOf(b),
        metrics:orderedBondFields(b.metrics),notes:b.notes||'',family:orderedBondFields(b.family),romance:orderedBondFields(b.romance)});
}
function readBondFields(fields) {
    return Object.fromEntries(Object.keys(fields).map(key=>[key,vb('vb-'+key).value.trim()]));
}
function addNewFamilyBond(event) {
    event.preventDefault();
    const character=editableDraft(), old=editingBond;
    if(!character || (old && !character.family_bonds.includes(old))) return;
    const categories=selectedKinds(), name=vb('bond-name').value.trim(), relationship=vb('bond-relationship').value.trim();
    if(!name || !relationship || !categories.length) {
        vb('vb-title').textContent='Completá nombre, vínculo y categoría';
        return;
    }
    const linkedCharacterId=old?.linkedCharacterId || vb('bond-linked-character').value || null;
    const pair=!vb('vb-access').value && linkedCharacterId && (!old?.linkedCharacterId || pendingReverseBonds.has(old.id)) && vb('vb-reciprocal').checked;
    const bond={...old,id:old?.id || crypto.randomUUID(),name,relationship,roles:rolesOf({relationship}),categories,linkedCharacterId,
        state:vb('vb-state').value.trim(),notes:vb('bond-notes').value.trim(),
        metrics:Object.fromEntries(Object.keys(bondMetrics).filter(key=>vb("bond-"+key).value!=="").map(key=>[key,Number(vb('bond-'+key).value)]))};
    if(categories.includes('Familiar')) bond.family={kin:vb('vb-kin').value,...readBondFields(familyFields)};
    else delete bond.family;
    if(categories.includes('Romántica')) bond.romance=readBondFields(romanceFields);
    else delete bond.romance;
    if(vb('vb-access').value)bond.acl={mode:vb('vb-access').value};else delete bond.acl;
    if(bond.family && vb('vb-birth').hidden){delete bond.family.delivery;delete bond.family.position;}
    if(!pair && pendingReverseBonds.delete(bond.id))delete bond.pairId;
    if(pair){
        bond.pairId??=crypto.randomUUID();
        const fallback=inverseRoles(bond);
        pendingReverseBonds.set(bond.id,vb('bond-reverse-relationship').value.trim() || fallback || relationship);
    }
    const date=vb('vb-date').value.trim(), detail=vb('vb-detail').value.trim(), title=vb('vb-event').value.trim();
    const before=old?bondSnapshot(old):null,after=bondSnapshot(bond);
    const history=Array.isArray(old?.history)?old.history:[];
    if(title || date || detail || JSON.stringify(before)!==JSON.stringify(after) || (pair && !old?.linkedCharacterId)){
        bond.history=[...history,{title:title || (old?'Cambio en el vínculo':'Inicio del registro'),
            date,detail,recordedAt:new Date().toISOString(),before,after}];
    }
    if(old) character.family_bonds[character.family_bonds.indexOf(old)]=bond;
    else character.family_bonds.push(bond);
    vb('vb-filter').value='';
    hideAddFamilyBondDialog();
    renderFamilyBonds(character.family_bonds);
}

// ---------- Reflejar el vínculo en el personaje vinculado ----------

async function addReciprocalFamilyBond(bond, sourceCharacter, reverseRelationship) {
    const targetCharacterId = bond.linkedCharacterId;
    try {
        const { error } = await supabaseClient.rpc('cp_pair', {
            p_source: String(sourceCharacter.id), p_target: String(targetCharacterId),
            p_pair: bond.pairId, p_label: reverseRelationship
        });

        if (error) throw error;

        return true;
    } catch (error) {
        console.error('Error al reflejar el vínculo en el otro personaje:', error);
        showNotification(
            'El vínculo se guardó, pero no se pudo reflejar automáticamente en el otro personaje. ' +
            'Revisá los permisos de ambas fichas y la función cp_pair.',
            'error'
        );
        return false;
    }
}

// Los detalles se consultan al abrir la ficha, incluso para vínculos de la misma biblioteca.
async function openLinkedCharacter(characterId) {
    return loadCharacterDetails(characterId);
}

// ---------- Eliminar vínculo ----------

function removeFamilyBond(bond) {
    if (!currentUser || viewingUserId !== currentUser.id) {
        showNotification('No tienes permiso para editar este personaje', 'error');
        return;
    }

    const character = editableDraft();
    if (!character || !character.family_bonds) return;

    const bondIndex = character.family_bonds.indexOf(bond);
    if (bondIndex === -1) return;

    pendingReverseBonds.delete(bond.id);
    character.family_bonds.splice(bondIndex, 1);
    renderFamilyBonds(character.family_bonds);
}

function bondTraits(b) {
    return [[familyFields,b.family],[romanceFields,b.romance]].flatMap(([fields,values])=>
        Object.entries(fields).filter(([k])=>values?.[k]).map(([k,label])=>label+': '+values[k]));
}
function bondHistory(card,bond) {
    const history=Array.isArray(bond.history)?bond.history:[];
    const panel=cpNode('details',null,card);
    panel.className='vb-history';
    cpNode('summary','Evolución · '+history.length+(history.length===1?' registro':' registros'),panel);
    if(!history.length) cpNode('p','Sin registros anteriores. El próximo cambio guardará el estado actual como punto de partida.',panel);
    for(const event of [...history].reverse()){
        const a=event.before,b=event.after;
        if(!b)continue;
        const line=cpNode('article',null,panel);
        cpNode('small',event.date || new Date(event.recordedAt).toLocaleDateString('es-AR'),line);
        cpNode('strong',event.title,line);
        const describe=x=>[x.relationship,x.state].filter(Boolean).join(' · ');
        cpNode('p',(a?describe(a)+' → ':'')+describe(b),line);
        if(event.detail) cpNode('p',event.detail,line);
        const changes=cpNode('div',null,line);
        changes.className='vb-tags';
        for(const [k,label] of Object.entries(bondMetrics)){
            const from=a?.metrics?.[k],to=b.metrics?.[k];
            if(to!=null && from!==to) cpNode('span',label+' '+(from==null?'':from+' → ')+to,changes);
        }
        const compare=cpNode('details',null,line);
        cpNode('summary','Ver registro completo',compare);
        for(const [label,snap] of [['Antes',a],['Después',b]]){
            if(!snap) continue;
            cpNode('strong',label+' · '+(snap.categories||[]).join(' / '),compare);
            cpNode('p',Object.entries(bondMetrics).map(([k,n])=>n+' '+(snap.metrics?.[k]??'–')).join(' · '),compare);
            cpNode('p',bondTraits(snap).join(' · '),compare);
            if(snap.notes) cpNode('p',snap.notes,compare);
        }
    }
}

function renderFamilyBonds(bonds) {
    const container=vb('family-bonds-container');
    container.replaceChildren();
    const filter=vb('vb-filter').value;
    const rows=(bonds||[]).filter(b=>!filter || kindsOf(b).includes(filter));
    if(!rows.length) cpNode('p',filter?'No hay vínculos en esta categoría.':'Todavía no hay vínculos.',container).className='empty-placeholder';
    rows.forEach((bond,index)=>{
        const card=cpNode('article',null,container);
        card.className='family-bond-card';
        const header=cpNode('div',null,card);
        header.className='vb-bar';
        const heading=cpNode('div',null,header);
        if(bond.linkedCharacterId && !openedCharacter?.cp_preview){
            const link=cpButton(bond.name+' ↗',heading,()=>openLinkedCharacter(bond.linkedCharacterId));
            link.className='bond-title-link';
        }else cpNode('strong',bond.name,heading);
        cpNode('p',[bond.relationship,bond.state].filter(Boolean).join(' · '),heading);
        if(editMode){
            const controls=cpNode('div',null,header);
            cpButton('Editar y registrar',controls,e=>showAddFamilyBondDialog(e,bond));
            cpButton('Quitar',controls,()=>{
                if(confirm('¿Quitar este vínculo y su historial al guardar? La otra ficha conserva su versión.'))removeFamilyBond(bond);
            }).className='vb-remove';
        }
        const tags=cpNode('div',null,card);
        tags.className='vb-tags';
        for(const name of kindsOf(bond))cpNode('span',name,tags);
        const content=cpNode('div',null,card);
        content.className='vb-content';
        const chart=cpNode('canvas',null,content);
        chart.width=480;chart.height=450;chart.id='vb-radar-'+index;
        const metrics=bond.metrics||{};
        chart.setAttribute('aria-label',Object.entries(bondMetrics).map(([k,n])=>n+' '+(metrics[k]??0)).join(', '));
        const text=cpNode('div',null,content);
        if(bond.family?.kin && bond.family.kin!=='auto')cpNode('strong',kinLabels[kinOf(bond)],text);
        for(const item of bondTraits(bond))cpNode('p',item,text);
        if(bond.notes)cpNode('p',bond.notes,text).className='vb-notes';
        if(!text.childNodes.length)cpNode('small','Sin notas adicionales.',text);
        if(['affinity','trust','admiration','influence','dependence'].every(k=>metrics[k]!=null))drawRadarChart(chart.id,metrics);else chart.hidden=true;
        cpNode('p',Object.entries(bondMetrics).filter(([k])=>metrics[k]!=null).map(([k,n])=>n+' '+metrics[k]).join(' · '),card);
        bondHistory(card,bond);
    });
}

// ---------- Gráfico radar (Canvas) ----------

function drawRadarChart(canvasId, metrics) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) / 3.2;

    ctx.clearRect(0, 0, width, height);

    const labels = ['Afinidad', 'Confianza', 'Admiración', 'Influencia', 'Dependencia'];
    const values = [metrics.affinity, metrics.trust, metrics.admiration, metrics.influence, metrics.dependence];
    const numPoints = labels.length;
    const angleStep = (Math.PI * 2) / numPoints;

    const gridColor        = 'rgba(200, 200, 200, 0.3)';
    const axisColor        = 'rgba(150, 150, 150, 0.5)';
    const dataFillColor    = 'rgba(188, 107, 255, 0.4)';
    const dataStrokeColor  = 'rgb(165, 87, 255)';
    const labelColor       = '#333333';
    const levels           = 5;

    // Grid concéntrico
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let i = 1; i <= levels; i++) {
        ctx.beginPath();
        const levelRadius = (radius / levels) * i;
        for (let j = 0; j <= numPoints; j++) {
            const angle = angleStep * j - Math.PI / 2;
            const x = centerX + Math.cos(angle) * levelRadius;
            const y = centerY + Math.sin(angle) * levelRadius;
            j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
    }

    // Ejes
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1;
    for (let i = 0; i < numPoints; i++) {
        const angle = angleStep * i - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius);
        ctx.stroke();
    }

    // Números en los niveles
    ctx.fillStyle = 'rgba(150, 150, 150, 0.8)';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 1; i <= levels; i++) {
        const levelRadius = (radius / levels) * i;
        ctx.fillText(Math.round((10 / levels) * i), centerX, centerY - levelRadius - 5);
    }

    // Polígono de datos
    ctx.fillStyle = dataFillColor;
    ctx.strokeStyle = dataStrokeColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < numPoints; i++) {
        const angle = angleStep * i - Math.PI / 2;
        const distance = ((values[i] || 0) / 10) * radius;
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Puntos en los vértices
    ctx.fillStyle = dataStrokeColor;
    for (let i = 0; i < numPoints; i++) {
        const angle = angleStep * i - Math.PI / 2;
        const distance = ((values[i] || 0) / 10) * radius;
        const x = centerX + Math.cos(angle) * distance;
        const y = centerY + Math.sin(angle) * distance;

        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = dataStrokeColor;
        ctx.lineWidth = 2.5;
    }

    // Etiquetas
    ctx.fillStyle = labelColor;
    ctx.font = 'bold 13px Arial';
    for (let i = 0; i < numPoints; i++) {
        const angle = angleStep * i - Math.PI / 2;
        const labelDistance = radius + 35;
        let x = centerX + Math.cos(angle) * labelDistance;
        let y = centerY + Math.sin(angle) * labelDistance;

        if (Math.abs(angle + Math.PI / 2) < 0.1) {
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; y -= 5;
        } else if (Math.abs(angle - Math.PI / 2) < 0.1) {
            ctx.textAlign = 'center'; ctx.textBaseline = 'top'; y += 5;
        } else if (angle > -Math.PI / 2 && angle < Math.PI / 2) {
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; x += 8;
        } else {
            ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; x -= 8;
        }

        ctx.fillText(labels[i], x, y);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
}
// El árbol solo recorre conexiones familiares. Nunca deduce parentesco por coincidencia de nombres.
const treePanel = vb('vb-tree-panel');
const kinStep = {parent:-1,cousin:0,aunt:-1,niece:1,grandparent:-2,child:1,grandchild:2,sibling:0,partner:0,guardian:-1,ward:1,other:0};
let treeVersion=0,treeZoom=1,treeLayout=null;

function coupleStatus(bond){
    const roles=rolesOf(bond);
    const ex=roles.some(role=>/^ex\s*(pareja|novi[oa]|espos[oa])\b/i.test(role));
    if(!ex && bond.family?.kin!=='partner' && !roles.some(role=>inferKin(role)==='partner'||/^novi[oa]\b/i.test(role)))return null;
    return (bond.state||'').trim() || (ex?'Finalizada':'');
}
function heartStyle(status){
    const state=status.toLowerCase();
    if(['estable','reconciliación','activa'].includes(state))return 'active';
    if(['separación','finalizada','ruptura'].includes(state))return 'ended';
    if(['en crisis','distanciamiento'].includes(state))return 'crisis';
    if(['en desarrollo','reconciliación incierta'].includes(state))return 'pending';
    return 'unknown';
}
function familyKey(a,b){return JSON.stringify([a,b].sort());}
function sharedParents(edges){
    const children=new Map(),pairs=new Map(),joined=new Set();
    for(const edge of edges){
        if(!edge.child || !edge.biological || edge.otherOrigin)continue;
        if(!children.has(edge.child))children.set(edge.child,[]);
        children.get(edge.child).push(edge);
    }
    for(const [child,links] of children){
        if(links.length!==2)continue;
        const [a,b]=links.map(link=>link.parent);
        if(a===b)continue;
        const key=familyKey(a,b);
        if(!pairs.has(key))pairs.set(key,{a,b,children:[]});
        pairs.get(key).children.push(child);
        links.forEach(link=>joined.add(link));
    }
    return {pairs,joined};
}

function treeKin(bond,mode){
    const kinds=kindsOf(bond);
    const couple=coupleStatus(bond)!==null;
    if(!kinds.includes('Familiar') && !couple)return null;
    const type=couple && kinOf(bond)==='other'?'partner':kinOf(bond);
    if(mode==='blood' && (!['parent','child','grandparent','grandchild','sibling','cousin','aunt','niece'].includes(type) || bond.family?.origin!=='Biológica'))return null;
    if(mode==='succession' && (type!=='child' || bond.family?.succession!=='Sí'))return null;
    return type;
}

async function collectFamily(root,mode,version){
    const key=String(root.id);
    const nodes=new Map([[key,{id:key,name:root.name,level:0,root:true}]]);
    const edges=[],seenEdges=new Map(),loaded=new Set([key]);
    let frontier=[root],partial=false,conflicts=0;
    // Hasta tres saltos, con lotes pequeños para no cargar bibliotecas enteras.
    for(let depth=0;depth<3 && frontier.length;depth++){
        const next=new Set();
        for(const row of frontier){
            const from=nodes.get(String(row.id));
            if(!from || row.cp_hidden || row.cp_blocked?.includes('bonds'))continue;
            const bonds=[...(row.family_bonds||[])];
            if(mode==='succession')bonds.sort((a,b)=>(Number(a.family?.rank)||Infinity)-(Number(b.family?.rank)||Infinity));
            for(const [index,bond] of bonds.entries()){
                const kin=treeKin(bond,mode);
                if(!kin)continue;
                const linked=bond.linkedCharacterId!=null && bond.linkedCharacterId!=='';
                const id=linked?String(bond.linkedCharacterId):'text:'+from.id+':'+(bond.id??index);
                if(id===from.id)continue;
                const edgeKey=familyKey(from.id,id);
                const level=from.level+kinStep[kin];
                if(Math.abs(level)>3){partial=true;continue;}
                if(nodes.has(id) && nodes.get(id).level!==level){conflicts++;continue;}
                if(!nodes.has(id)){
                    if(nodes.size>=60){partial=true;continue;}
                    nodes.set(id,{id,level,name:bond.name,relation:bond.relationship,linked,
                        origin:bond.family?.origin,rank:bond.family?.rank,rights:bond.family?.succession});
                }
                const child=kin==='child'?nodes.get(id):kin==='parent'?from:null;
                if(child && !child.birth && (bond.family?.delivery || bond.family?.position)){
                    child.birth=[bond.family.delivery && 'Parto '+bond.family.delivery,bond.family.position && 'Lugar '+bond.family.position].filter(Boolean).join(' · ');
                }
                let edge=seenEdges.get(edgeKey);
                if(!edge){
                    edge={from:from.id,to:id,label:bond.relationship,states:[]};
                    edges.push(edge);seenEdges.set(edgeKey,edge);
                }
                const status=coupleStatus(bond);
                if(mode==='all' && status!==null){
                    edge.couple=true;
                    if(status && !edge.states.includes(status))edge.states.push(status);
                }
                const origin=bond.family?.origin;
                if(origin==='Adoptiva')edge.adopted=true;
                if(child){
                    edge.child=child.id;
                    edge.parent=kin==='child'?from.id:id;
                    if(origin==='Biológica')edge.biological=true;
                    else if(origin)edge.otherOrigin=true;
                }
                if(linked && !loaded.has(id))next.add(id);
            }
        }
        if(root.cp_preview || depth===2)break;
        frontier=[];
        const ids=[...next];
        for(let start=0;start<ids.length;start+=6){
            if(version!==treeVersion)return null;
            const batch=ids.slice(start,start+6);
            batch.forEach(id=>loaded.add(id));
            try{
                const {data,error}=await cpRead('detail',null,batch);
                if(error)throw error;
                for(const row of data||[]){
                    const id=String(row.id);
                    if(!batch.includes(id))continue;
                    if(row.cp_hidden){nodes.delete(id);continue;}
                    const node=nodes.get(id);
                    if(!node)continue;
                    node.name=row.name;
                    if(row.cp_blocked?.includes('bonds'))continue;
                    const parsed=normalizeCharacter(row);
                    frontier.push({id,family_bonds:parsed.family_bonds});
                }
            }catch{partial=true;}
        }
    }
    return {nodes:[...nodes.values()],edges:edges.filter(e=>nodes.has(e.from)&&nodes.has(e.to)),conflicts,partial};
}

function drawFamilyTree(layout){
    const frame=vb('vb-map');
    frame.replaceChildren();
    const levels=new Map();
    for(const node of layout.nodes){
        if(!levels.has(node.level))levels.set(node.level,[]);
        levels.get(node.level).push(node);
    }
    const min=Math.min(...levels.keys()),max=Math.max(...levels.keys());
    const {pairs,joined}=sharedParents(layout.edges);
    const width=Math.max(...[...levels.values()].map(row=>row.length))*240+56;
    const height=(max-min+1)*224+40;
    const stage=cpNode('div',null,frame);
    stage.className='vb-stage';
    Object.assign(stage.style,{width:width+'px',height:height+'px',transform:'scale('+treeZoom+')'});
    frame.style.width=width*treeZoom+'px';frame.style.height=height*treeZoom+'px';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('width',width);svg.setAttribute('height',height);
    svg.setAttribute('aria-hidden','true');stage.append(svg);
    const positions=new Map();
    for(const [level,row] of levels){
        if(level===0){
            const root=row.splice(row.findIndex(n=>n.root),1)[0];
            row.splice(Math.floor(row.length/2),0,root);
        }
        row.forEach((node,i)=>{
            const x=width/2+(i-(row.length-1)/2)*240,y=(level-min)*224+124;
            positions.set(node.id,{x,y});
            const canOpen=node.linked && !openedCharacter.cp_preview;
            const box=cpNode(canOpen?'button':'div',null,stage);
            box.className='vb-person'+(node.root?' vb-root':'');
            box.style.left=x+'px';box.style.top=y+'px';
            cpNode('small',node.root?'Ficha actual':node.relation,box);
            cpNode('strong',node.name,box);
            const subtitle=[node.origin,node.rights==='Sí'?(node.rank?'Sucesión · '+node.rank:'Con sucesión'):''].filter(Boolean).join(' · ');
            if(subtitle)cpNode('small',subtitle,box);
            if(node.birth)cpNode('small',node.birth,box);
            box.title=[node.name,node.relation,subtitle,node.birth].filter(Boolean).join(' · ');
            if(canOpen)box.onclick=()=>{treePanel.close();openLinkedCharacter(node.id);};
        });
    }
    const names=new Map(layout.nodes.map(n=>[n.id,n.name]));
    const message=vb('vb-heart-info');
    message.textContent='';
    message.hidden=true;
    function line(d,style,adopted=false){
        const path=document.createElementNS(svg.namespaceURI,'path');
        path.setAttribute('d',d);
        path.setAttribute('class',style);
        if(adopted)path.setAttribute('stroke-dasharray','6 5');
        svg.append(path);
    }
    function heart(edge,x,y){
        const status=edge.states.join(' / ') || 'Estado sin definir';
        const style=heartStyle(status);
        const title=names.get(edge.from)+' y '+names.get(edge.to)+' · '+status;
        const button=cpNode('button',null,stage);
        button.type='button';button.className='vb-heart '+style;
        button.style.left=x+'px';button.style.top=y+'px';
        button.title=title;button.setAttribute('aria-label',title);
        const icon=document.createElementNS(svg.namespaceURI,'svg');
        icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
        const path=document.createElementNS(svg.namespaceURI,'path');
        path.setAttribute('d','M12 21C8 17 2 13 2 8A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8C22 13 16 17 12 21Z');
        icon.append(path);
        if(style==='crisis'||style==='ended'||style==='pending'){
            const mark=document.createElementNS(svg.namespaceURI,'path');
            mark.setAttribute('d',style==='pending'?'M9 9Q9 6 12 6Q17 7 13 11L12 13M12 16v.3':'M12 4L10 10L14 11L11 20');
            mark.setAttribute('class','vb-mark');icon.append(mark);
        }
        button.append(icon);
        button.onclick=()=>{message.textContent=title;message.hidden=false;};
    }
    const couples=new Map(layout.edges.filter(e=>e.couple).map(e=>[familyKey(e.from,e.to),e]));
    for(const [key,pair] of pairs){
        const a=positions.get(pair.a),b=positions.get(pair.b);
        const x=(a.x+b.x)/2,y=a.y+(Math.abs(a.x-b.x)>241?78:0);
        line('M'+a.x+' '+a.y+' V'+y+' H'+b.x+' V'+b.y,'vb-union');
        if(couples.has(key))heart(couples.get(key),x,y);
        const branch=a.y+112;
        line('M'+x+' '+y+' V'+branch,'vb-stem');
        for(const id of pair.children){
            const child=positions.get(id);
            line('M'+x+' '+branch+' H'+child.x+' V'+child.y,'vb-child');
        }
    }
    for(const edge of layout.edges){
        if(joined.has(edge) || pairs.has(familyKey(edge.from,edge.to)))continue;
        const a=positions.get(edge.from),b=positions.get(edge.to);
        const x=(a.x+b.x)/2,mid=(a.y+b.y)/2;
        let d,y=mid;
        if(a.y===b.y){
            const bend=Math.abs(b.x-a.x)>241?112:0;
            y-=bend*0.75;
            d='M'+a.x+' '+a.y+' C'+a.x+' '+(a.y-bend)+' '+b.x+' '+(b.y-bend)+' '+b.x+' '+b.y;
        }else{
            d='M'+a.x+' '+a.y+' C'+a.x+' '+mid+' '+b.x+' '+mid+' '+b.x+' '+b.y;
        }
        line(d,'vb-link',edge.adopted);
        if(edge.couple)heart(edge,x,y);
    }
    const root=layout.nodes.find(n=>n.root);
    const p=positions.get(root.id),scroller=vb('vb-scroll');
    scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2+(p.x-width/2)*treeZoom;
    scroller.scrollTop=p.y*treeZoom-scroller.clientHeight/2;
}
async function openFamilyTree(){
    const root=draft || openedCharacter;
    if(!root || root.cp_hidden || root.cp_blocked?.includes('bonds'))return;
    const version=++treeVersion;
    treeLayout=null;
    if(!treePanel.open){
        vb('vb-mode').value='all';
        treePanel.showModal();
    }
    vb('vb-map').replaceChildren();
    const info=vb('vb-tree-info');
    vb('vb-heart-info').hidden=true;
    info.textContent='Consultando parentescos visibles…';
    const layout=await collectFamily(root,vb('vb-mode').value,version);
    if(!layout || version!==treeVersion || root!==(draft || openedCharacter))return;
    treeLayout=layout;
    treeZoom=1;
    const total=layout.nodes.length-1;
    info.textContent=(total?total===1?'1 familiar visible':total+' familiares visibles':'Sin parentescos registrados para esta vista')+
        (root.cp_preview?' · En «Ver como» se muestran solo vínculos directos.':' · Hasta tres saltos desde la ficha.')+
        (layout.partial?' Se muestran resultados parciales.':'')+
        (layout.conflicts?' Hay generaciones incompatibles. Revisá los vínculos.':'');
    drawFamilyTree(layout);
}
vb('vb-tree').onclick=openFamilyTree;
vb('vb-mode').onchange=openFamilyTree;
vb('vb-close').onclick=()=>treePanel.close();
treePanel.addEventListener('close',()=>{if(treePanel.open)return;treeVersion++;treeLayout=null;vb('vb-map').replaceChildren();});
for(const [id,step] of [['vb-less',-0.15],['vb-more',0.15],['vb-center',0]]){
    vb(id).onclick=()=>{
        if(!treeLayout)return;
        treeZoom=step?Math.max(0.45,Math.min(1.6,treeZoom+step)):1;
        drawFamilyTree(treeLayout);
    };
}
