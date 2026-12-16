// ---------- Navegación de páginas ----------

function showPage(pageNumber) {
    [page1, page2, page3, page4, page5, page6, page7, page8].forEach(page => {
        page.classList.remove('active');
    });

    document.getElementById(`page-${pageNumber}`).classList.add('active');
    pageIndicator.textContent = `Página ${pageNumber} de ${totalPages}`;
    currentPage = pageNumber;
}

function prevPage() {
    if (currentPage > 1) showPage(currentPage - 1);
}

function nextPage() {
    if (currentPage < totalPages) showPage(currentPage + 1);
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
    return !!currentUser && viewingUserId === currentUser.id &&
        character?.user_id === currentUser.id && characters.includes(character);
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
    const character = linked || characters.find(c => c.id === characterId);
    if (!character || !canLeaveBook()) return;
    resetBookState();
    openedCharacter = character;
    currentCharacterId = character.id;
    fillCharacterData(character);
    bookContainer.classList.remove('hidden');
    showPage(1);
    setEditMode(false);
}

function closeBook() {
    if (!canLeaveBook()) return;
    resetBookState();
    bookContainer.classList.add('hidden');
    currentCharacterId = null;
    openedCharacter = null;
}

function readList(value) {
    const list = typeof value === 'string' ? JSON.parse(value) : value;
    return list ?? [];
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
    mainImage.src = character.image || '/api/placeholder/200/200';
    mainImage.classList.add('clickable-image');

    const newMainImage = mainImage.cloneNode(true);
    mainImage.parentNode.replaceChild(newMainImage, mainImage);
    newMainImage.addEventListener('click', () => {
        if (!editMode && newMainImage.src) openLightbox(newMainImage.src);
    });

    displayField(document.getElementById('character-age'), character.age, '—');
    displayField(document.getElementById('character-birthday'), character.birthday, 'DD/MM/YYYY');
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
    document.querySelectorAll('.personality-slider').forEach(s => { s.value = 50; });
    if (character.personality) {
        const personality = typeof character.personality === 'string'
            ? JSON.parse(character.personality)
            : character.personality;
        Object.keys(personality).forEach(trait => {
            const slider = document.querySelector(`[data-trait="${trait}"]`);
            if (slider) slider.value = personality[trait];
        });
    }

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

function setEditMode(enabled) {
    if (enabled) {
        if (editMode || !canEdit(openedCharacter)) return;
        draft = structuredClone(openedCharacter);
        for (const key of ['gallery', 'family_bonds', 'unique_skills']) {
            draft[key] = readList(draft[key]);
        }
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
    renderGallery(readList(character.gallery));
    renderFamilyBonds(readList(character.family_bonds));
    renderUniqueSkills(readList(character.unique_skills));
}

window.addEventListener('beforeunload', event => {
    if (editMode || saving) {
        event.preventDefault();
        event.returnValue = true;
    }
});
