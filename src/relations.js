function showAddRelationDialog() {
    addRelationDialog.classList.remove('hidden');
    document.getElementById('relation-name').value = '';
    document.getElementById('relation-type').value = 'mother';
    relationImagePreview.src = '/api/placeholder/100/100';
}

function hideAddRelationDialog() {
    addRelationDialog.classList.add('hidden');
}

async function addNewRelation(e) {
    e.preventDefault();

    if (!currentUser || viewingUserId !== currentUser.id) {
        showNotification('No tienes permiso para editar este personaje', 'error');
        return;
    }

    const name = document.getElementById('relation-name').value.trim();
    const type = document.getElementById('relation-type').value;

    if (!name) {
        showNotification('Por favor, introduce un nombre para la relación', 'error');
        return;
    }

    const character = editableDraft();
    if (!character) return;
    character.relations = readList(character.relations);

    const newRelation = {
        name,
        type,
        image: selectedImage(relationImagePreview)
    };

    character.relations.push(newRelation);
    hideAddRelationDialog();
}
