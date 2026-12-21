// ---------- Navegación de páginas ----------

function showPage(pageNumber) {
    const pages = bookContainer.querySelectorAll('.book-page');
    if (pageNumber < 1 || pageNumber > pages.length) return;
    pages.forEach((page, index) => {
        page.classList.toggle('active', index + 1 === pageNumber);
    });
    currentPage = pageNumber; window.organizer?.page(pageNumber);
    pageIndicator.textContent = `Página ${currentPage} de ${pages.length}`;
    prevPageBtn.disabled = currentPage === 1;
    nextPageBtn.disabled = currentPage === pages.length;
}

function prevPage() {
    if (currentPage > 1) showPage(currentPage - 1);
}

function nextPage() {
    showPage(currentPage + 1);
}

// ---------- Abrir / cerrar libro ----------

// La ficha abierta puede pertenecer a otra biblioteca. Nunca se agrega al listado.
let openedCharacter = null;
let draft = null;
let saving = false;
let pendingImages = 0;
let navigationVersion = 0;
const pendingReverseBonds = new Map();

function canEdit(character) {
    // La lista puede estar recargándose. La propiedad viene de la fila autenticada.
    return !!currentUser?.id && viewingUserId === currentUser.id &&
        character?.user_id === currentUser.id && character.id != null &&
        !character.cp_preview && !character.cp_hidden &&
        !Object.hasOwn(character, 'cp_blocked') && !Object.hasOwn(character, 'cp_marked');
}

function editableDraft() {
    return editMode && !saving && canEdit(openedCharacter) ? draft : null;
}

function canLeaveBook() {
    return !saving && (!editMode || confirm('¿Descartar los cambios sin guardar?'));
}

function resetBookState() {
    navigationVersion++;
    draft = null;
    editMode = false;
    pendingReverseBonds.clear();
    characterImageUpload.value = '';
    galleryImageUpload.value = '';
}

function openBook(characterId, linked = null) {
    const character = linked;
    if (!character) return loadCharacterDetails(characterId, viewingUserId);
    if (!canLeaveBook()) return;
    try {
        openedCharacter = normalizeCharacter(character);
    } catch (error) {
        showNotification(error.message, 'error');
        return;
    }
    resetBookState();
    currentCharacterId = character.id;
    fillCharacterData(openedCharacter);
    bookContainer.classList.remove('hidden');
    showPage(window.organizer?.remember(character) || 1);
    setEditMode(false);
}

function closeBook() {
    if (!canLeaveBook()) return;
    resetBookState();
    cpDialog.close();
    bookContainer.classList.add('hidden');
    currentCharacterId = null;
    openedCharacter = null; window.organizer?.tabs();
}

// Las filas antiguas a veces contienen JSON serializado dentro de JSON.
function normalizeCharacter(row) {
    const character = { ...row };
    const lists = [...cpSections.map(([k])=>'cp_'+k+'_data'),'gallery', 'family_bonds', 'unique_skills'];
    const records = ['cp_state', 'personality', 'warrior_types', 'elements', 'subelements'];
    for (const key of [...lists, ...records]) {
        let value = row[key];
        try {
            for (let depth = 0; depth < 2 && typeof value === 'string'; depth++) {
                value = value.trim() ? JSON.parse(value) : null;
            }
            const list = lists.includes(key);
            value ??= list ? [] : {};
            if (typeof value !== 'object' || Array.isArray(value) !== list) throw new Error();
            if (list && value.some(item => key === 'gallery'
                ? typeof item !== 'string' && typeof item?.src !== 'string'
                : !item || typeof item !== 'object' || Array.isArray(item))) throw new Error();
            character[key] = value;
        } catch {
            throw new Error(`No se pudo leer el campo ${key}. La ficha original se conserva sin cambios.`);
        }
    }
    return character;
}

function displayField(element, value, hint) {
    element.dataset.placeholder = hint;
    element.textContent = value ?? '';
}

// ---------- Llenado de datos ----------

function fillCharacterData(character) {
    // Página 1: Información básica
    document.getElementById('character-name').textContent = character.name;

    const mainImage = document.getElementById('character-main-image');
    mainImage.removeAttribute('src');
    mainImage.classList.add('clickable-image');

    const newMainImage = mainImage.cloneNode(true);
    mainImage.parentNode.replaceChild(newMainImage, mainImage);
    cpMedia.show(newMainImage,character.image);
    newMainImage.addEventListener('click', () => {
        if (!editMode && openedCharacter?.image) cpMedia.zoom(openedCharacter.image);
    });

    displayField(document.getElementById('character-age'), character.age, '—');
    displayField(document.getElementById('character-birthday'), character.birthday, 'Día / mes / año');
    displayField(document.getElementById('character-occupation'), character.occupation, '—');
    displayField(document.getElementById('character-race'), character.race, '—');
    displayField(document.getElementById('character-origin'), character.origin, '—');
    displayField(document.getElementById('character-location'), character.location, '—');

    // Apariencia física
    displayField(document.getElementById('character-face'), character.face, '—');
    displayField(document.getElementById('character-height'), character.height, '—cm');
    displayField(document.getElementById('character-weight'), character.weight, '—kg');
    displayField(document.getElementById('character-hair-color'), character.hair_color, '—');
    displayField(document.getElementById('character-hair-style'), character.hair_style, '—');
    displayField(document.getElementById('character-facial-decorations'), character.facial_decorations, '—');
    displayField(document.getElementById('character-skin'), character.skin, '—');
    displayField(document.getElementById('character-scars'), character.scars, '—');
    displayField(document.getElementById('character-tattoos'), character.tattoos, '—');
    displayField(document.getElementById('character-piercings'), character.piercings, '—');
    displayField(document.getElementById('character-birthmarks'), character.birthmarks, '—');

    // Voz
    displayField(document.getElementById('character-voice'), character.voice, '—');
    displayField(document.getElementById('character-speaking-style'), character.speaking_style, '—');
    displayField(document.getElementById('character-speaking-rhythm'), character.speaking_rhythm, '—');
    displayField(document.getElementById('character-speaking-tempo'), character.speaking_tempo, '—');
    displayField(document.getElementById('character-pronunciation'), character.pronunciation, '—');
    displayField(document.getElementById('character-accent'), character.accent, '—');

    // Página 2: Personalidad — Núcleo interno
    displayField(document.getElementById('primary-need'), character.primary_need, 'Aquello que necesita para sentirse completo (Ej.: Pertenecer / Control).');
    displayField(document.getElementById('root-belief'), character.root_belief, 'Ej.: "Si no soy útil, no valgo." / "El afecto siempre tiene un costo."');
    displayField(document.getElementById('greatest-fear'), character.greatest_fear, 'Ser abandonado');
    displayField(document.getElementById('character-priorities'), character.priorities, 'Ej.: Familia, libertad, reconocimiento');

    // Espectro emocional
    const emotions = ['anger', 'joy', 'fear', 'sadness', 'surprise', 'disgust'];
    emotions.forEach(e => {
        document.getElementById(`emotion-${e}`).value = character[`emotion_${e}`] ?? 5;
        document.getElementById(`${e}-value`).textContent = `${character[`emotion_${e}`] ?? 5}/10`;
        displayField(document.getElementById(`${e}-expression`), character[`${e}_expression`], '—');
    });

    // Gatillos emocionales
    displayField(document.getElementById('trigger-red'), character.trigger_red, 'Que lo subestimen, perder el control');
    displayField(document.getElementById('trigger-yellow'), character.trigger_yellow, 'Silencios prolongados, preguntas sobre su pasado');
    displayField(document.getElementById('trigger-green'), character.trigger_green, 'Rutinas predecibles, que le pidan consejo');

    // Página 3: Rasgos (sliders)
    document.querySelectorAll('.personality-slider').forEach(slider => {
        slider.value = character.personality[slider.dataset.trait] ?? 50;
    });

    // Página 4: Vínculos familiares
    displayField(document.getElementById('family-climate'), character.family_climate, '—');
    displayField(document.getElementById('family-disappointment'), character.family_disappointment, '—');
    displayField(document.getElementById('family-pride'), character.family_pride, '—');

    // Página 5: Habilidades
    fillSkills(character);

    // Página 7: Historia
    displayField(document.getElementById('character-story'), character.story, 'La historia del personaje aparecerá aquí...');
}

// Las colecciones se copian antes de editar para poder descartar incluso cambios anidados.
function toggleEditMode() {
    if (canEdit(openedCharacter)) setEditMode(true);
}

function renderLife(character, enabled) {
    const life = visibleLife(character);
    const input = document.getElementById('character-life');
    if (!input) return;
    const value = document.getElementById('life-value');
    const portrait = document.getElementById('character-main-image');
    document.getElementById('life-panel').hidden = !enabled && !life;
    document.getElementById('life-note').hidden = !enabled;
    value.hidden = enabled;
    value.textContent = life;
    input.hidden = !enabled;
    input.value = life;
    paintLifePortrait(portrait, life);
    input.onchange = () => {
        const target = editableDraft();
        if (!target || target !== character) return;
        if (input.value) target.personality.cp_life = input.value;
        else delete target.personality.cp_life;
        paintLifePortrait(portrait, visibleLife(target));
    };
}

function setEditMode(enabled, version = null) {
    if (enabled) {
        if (editMode || !canEdit(openedCharacter)) return;
        draft = structuredClone(version || openedCharacter);
    }
    editMode = enabled;
    const character = draft || openedCharacter;
    editCharacterBtn.classList.toggle('hidden', enabled || !canEdit(openedCharacter));
    deleteCharacterBtn.classList.toggle('hidden', !canEdit(openedCharacter));
    saveCharacterBtn.classList.toggle('hidden', !enabled);
    addGalleryImageBtn.classList.toggle('hidden', !enabled);
    imageUploadOverlay.classList.toggle('hidden', !enabled);
    document.getElementById('add-family-bond-btn').classList.toggle('hidden', !enabled);
    addUniqueSkillBtn.classList.toggle('hidden', !enabled);

    bookContainer.querySelectorAll('.editable').forEach(el => {
        el.contentEditable = enabled ? 'plaintext-only' : 'false';
    });
    bookContainer.querySelectorAll('.personality-slider, .emotion-slider').forEach(s => {
        s.disabled = !enabled;
    });
    setSkillsEditMode(enabled);
    if(!window.atlas)renderGallery(character.gallery);
    renderFamilyBonds(character.family_bonds);
    if(!window.atlas)renderUniqueSkills(character.unique_skills);
    window.organizer?.paint(character);
    renderLife(character, enabled);
    window.atlas?.paint(character);
    cpPaint(character);
    cpEditor.begin(character,enabled,version);
}

window.addEventListener('beforeunload', event => {
    if (editMode || saving) {
        event.preventDefault();
        event.returnValue = true;
    }
});



