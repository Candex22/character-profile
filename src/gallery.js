function renderGallery(gallery) {
    const galleryContainer = document.getElementById('character-gallery');
    galleryContainer.innerHTML = '';

    if (gallery.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'empty-placeholder';
        empty.textContent = 'No hay imágenes en la galería.';
        galleryContainer.appendChild(empty);
        return;
    }

    gallery.forEach((image, index) => {
        const galleryItem = document.createElement('div');
        galleryItem.className = 'gallery-item';

        const img = document.createElement('img');
        img.loading = 'lazy';
        img.src = image || '/api/placeholder/180/180';
        img.alt = 'Imagen de galería';
        img.classList.add('clickable-image');

        img.addEventListener('click', () => {
            if (!editMode) openLightbox(img.src);
        });

        galleryItem.appendChild(img);

        if (editMode) {
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-gallery-item';
            deleteBtn.innerHTML = '<i class="fas fa-times"></i>';
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                removeGalleryImage(index);
            });
            galleryItem.appendChild(deleteBtn);
        }

        galleryContainer.appendChild(galleryItem);
    });
}

async function addGalleryImage(e) {
    const file = e.target.files[0];
    const character = editableDraft();
    if (!file || !character) return;
    galleryImageUpload.value = '';
    const src = await readImage(file);
    if (!src || character !== editableDraft()) return;
    character.gallery.push(src);
    renderGallery(character.gallery);
}

function removeGalleryImage(index) {
    const character = editableDraft();
    if (!character) return;
    character.gallery.splice(index, 1);
    renderGallery(character.gallery);
}
