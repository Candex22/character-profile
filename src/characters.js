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
        for (let i = 1; i <= 18; i++) {
            const slider = document.getElementById(`trait-${i}`);
            if (slider) defaultPersonality[slider.getAttribute('data-trait')] = 50;
        }

        const nextOrderIndex = characters.filter(c => (c.folder_id || null) === (currentFolderId || null)).length;

        const newCharacter = {
            user_id: currentUser.id,
            name,
            image: selectedImage(newCharacterImagePreview),
            personality: defaultPersonality,
            gallery: [],
            folder_id: currentFolderId,
            order_index: nextOrderIndex
        };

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

async function saveCharacter() {
    const character = editableDraft();
    if (!character) return;
    if (pendingImages) {
        showNotification('Esperá a que terminen de cargar las imágenes.', 'error');
        return;
    }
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
        character[`emotion_${e}`]    = parseInt(document.getElementById(`emotion-${e}`).value);
        character[`${e}_expression`] = document.getElementById(`${e}-expression`).textContent;
    });

    // Gatillos emocionales
    character.trigger_red    = document.getElementById('trigger-red').textContent;
    character.trigger_yellow = document.getElementById('trigger-yellow').textContent;
    character.trigger_green  = document.getElementById('trigger-green').textContent;

    // Página 3: Rasgos (sliders)
    const personality = { ...character.personality };
    document.querySelectorAll('.personality-slider').forEach(slider => {
        personality[slider.getAttribute('data-trait')] = parseInt(slider.value);
    });
    character.personality = personality;

    // Página 4: Vínculos familiares — datos generales
    character.family_climate        = document.getElementById('family-climate').textContent;
    character.family_disappointment = document.getElementById('family-disappointment').textContent;
    character.family_pride          = document.getElementById('family-pride').textContent;

    if (!character.name.trim()) {
        showNotification('El nombre no puede quedar vacío.', 'error');
        return;
    }
    collectSkillsData(character);

    // Página 7: Historia
    character.story = document.getElementById('character-story').textContent;

    // Enviar solo los campos editados, sin tocar el orden ni la carpeta.
    const changes = Object.fromEntries(Object.entries(character).filter(([key, value]) =>
        !['id', 'user_id', 'folder_id', 'order_index'].includes(key) &&
        value !== openedCharacter[key] && JSON.stringify(value) !== JSON.stringify(openedCharacter[key])
    ));
    saving = true;
    bookContainer.inert = true;
    try {
        if (Object.keys(changes).length) {
            const { error } = await supabaseClient
                .from('characters')
                .update(changes)
                .eq('id', character.id)
                .eq('user_id', currentUser.id)
                .select('id').single();
            if (error) throw error;
        }
        Object.assign(openedCharacter, changes);
        const summary = characters.find(c => c.id === character.id);
        if (summary) {
            summary.name = character.name;
            summary.image = character.image;
            summary.personality = { cp_life: visibleLife(character) };
            Object.assign(summary,{cp_state:character.cp_state,race:character.race,age:character.age,location:character.location,updated_at:new Date().toISOString()});
        }
        // El vínculo inverso requiere una segunda operación en Supabase.
        let incomplete = false;
        for (const bond of character.family_bonds) {
            if (!pendingReverseBonds.has(bond.id)) continue;
            const ok = await addReciprocalFamilyBond(
                bond, character, pendingReverseBonds.get(bond.id)
            );
            if (!ok) incomplete = true;
        }
        resetBookState();
        window.organizer?.saved(character);
        setEditMode(false);
        renderCharacterCircles();
        if (!incomplete) showNotification('Personaje guardado con éxito');
    } catch (error) {
        showNotification(`Error al guardar: ${error.message}`, 'error');
    } finally {
        bookContainer.inert = false;
        saving = false;
    }
}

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
    document.getElementById('character-main-image').src = src;
}


