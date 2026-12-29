let loginDialog, loginForm, logoutBtn, publicLibrariesBtn;

// Estado de autenticación
let currentUser = null;
let viewingUserId = null;
let viewingUsername = null; // Para almacenar el nombre del usuario cuya biblioteca estamos viendo

// Inicialización cuando DOM está listo
document.addEventListener('DOMContentLoaded', () => {
    // Obtener referencias a elementos DOM - eliminar referencias a registro
    loginDialog = document.getElementById('login-dialog');
    loginForm = document.getElementById('login-form');
    logoutBtn = document.getElementById('logout-btn');
    publicLibrariesBtn = document.getElementById('public-libraries-btn');

    // Verificar si Supabase ya está inicializado
    if (window.supabaseClient) {
        initAuth();
    } else {
        // Esperar a que Supabase esté listo
        document.addEventListener('supabaseReady', initAuth);
    }
});

// Inicialización de autenticación
async function initAuth() {
    console.log('Inicializando autenticación...');
    // Comprobar si hay una sesión activa
    const { data: { session }, error } = await supabaseClient.auth.getSession();

    if (session) {
        await setAuthenticatedUser(session.user);
        hideLoginDialog();
    } else {
        showLoginDialog();
    }

    setupAuthEventListeners();
}

// Configurar eventos de autenticación
function setupAuthEventListeners() {
    // Formulario de inicio de sesión
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            console.log('Intentando iniciar sesión con:', email);

            // Verifica que supabaseClient exista
            if (!window.supabaseClient) {
                throw new Error('Cliente de Supabase no inicializado');
            }

            const { data, error } = await window.supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                console.error('Error de Supabase:', error);
                throw error;
            }

            console.log('Inicio de sesión exitoso:', data);

            await setAuthenticatedUser(data.user);
            hideLoginDialog();
            showNotification('Sesión iniciada correctamente');
        } catch (error) {
            console.error('Error completo durante el inicio de sesión:', error);

            // Mensajes de error más específicos
            if (error.message.includes('Invalid login credentials')) {
                showNotification('Correo o contraseña incorrectos', 'error');
            } else if (error.message.includes('Email not confirmed')) {
                showNotification('Por favor, confirma tu correo electrónico antes de iniciar sesión', 'error');
            } else {
                showNotification(`Error: ${error.message}`, 'error');
            }
        }
    });

    // Botón de cerrar sesión
    logoutBtn.addEventListener('click', async () => {
        cpDialog.close();
        await supabaseClient.auth.signOut();
        currentUser = null;
        onHome = true;
        viewingUserId = null;
        characters = [];
        folders = [];
        resetBookState();
        closeBook();
        renderFolders();
        renderCharacterCircles();
        updateUIForAuthState();
        showLoginDialog();
        showNotification('Sesión cerrada');
    });

    // Ver bibliotecas públicas
    publicLibrariesBtn.addEventListener('click', showPublicLibraries);
}


// Establecer usuario autenticado
async function setAuthenticatedUser(user) {
    currentUser = user;
    viewingUserId = user.id;

    // Obtener datos del perfil del usuario, intentando diferentes tablas
    let userData = null;
    let error = null;

    // Intentar primero en la tabla 'users'
    const usersResult = await supabaseClient
        .from('users')
        .select('username')
        .eq('id', user.id)
        .single();

    if (!usersResult.error) {
        userData = usersResult.data;
    } else {
        console.log('No se encontró el usuario en la tabla users, intentando profiles...');

        // Intentar con la tabla 'profiles'
        const profilesResult = await supabaseClient
            .from('profiles')
            .select('username')
            .eq('id', user.id)
            .single();

        if (!profilesResult.error) {
            userData = profilesResult.data;
        } else {
            console.error('No se pudo obtener el perfil del usuario:', profilesResult.error);
            error = profilesResult.error;
        }
    }

    if (!error && userData) {
        currentUser.username = userData.username;
        viewingUsername = userData.username; // Inicialmente vemos nuestra propia biblioteca
    } else {
        // Si no hay perfil, usar el email como nombre de usuario
        currentUser.username = user.email ? user.email.split('@')[0] : 'Usuario';
        viewingUsername = currentUser.username;

        // Intentar crear un perfil para el usuario si no existe
        try {
            // Primero averiguar qué tabla existe
            const { error: checkUsersError } = await supabaseClient
                .from('users')
                .select('id')
                .limit(1);

            const { error: checkProfilesError } = await supabaseClient
                .from('profiles')
                .select('id')
                .limit(1);

            // Determinar qué tabla usar para crear el perfil
            const tableToUse = !checkUsersError ? 'users' : (!checkProfilesError ? 'profiles' : null);

            if (tableToUse) {
                console.log(`Creando perfil de usuario en la tabla ${tableToUse}...`);

                const { error: insertError } = await supabaseClient
                    .from(tableToUse)
                    .insert({
                        id: user.id,
                        username: currentUser.username,
                        created_at: new Date().toISOString()
                    });

                if (insertError) {
                    console.error(`Error al crear perfil en ${tableToUse}:`, insertError);
                } else {
                    console.log('Perfil creado correctamente');
                }
            }
        } catch (e) {
            console.error('Error al intentar crear perfil:', e);
        }
    }

    updateUIForAuthState();
    loadCharacters().then(renderHomeRecent);
}

// Actualizar la interfaz según el estado de autenticación
function updateUIForAuthState() {
    refreshLibraryMenu();
    cpRefreshRole();
    if (currentUser) {
        // Usuario logueado
        logoutBtn.classList.remove('hidden');
        publicLibrariesBtn.classList.remove('hidden');

        // Si estamos viendo nuestra propia biblioteca
        const isOwnLibrary = viewingUserId === currentUser.id;
        addCharacterBtn.classList.toggle('hidden', !isOwnLibrary);
        addFolderBtn.classList.toggle('hidden', !isOwnLibrary);

        const heading = document.getElementById('library-owner-info');
        heading.textContent = isOwnLibrary ? '' : 'Biblioteca de ' + (viewingUsername || 'otro usuario');
        heading.hidden = isOwnLibrary;
        document.querySelector('.library-actions').hidden = !isOwnLibrary;
    } else {
        document.getElementById('library-owner-info').hidden = true;
        document.querySelector('.library-actions').hidden = true;
        logoutBtn.classList.add('hidden');
        publicLibrariesBtn.classList.add('hidden');
        addCharacterBtn.classList.add('hidden');
        addFolderBtn.classList.add('hidden');
    }
}

// Mostrar diálogo de inicio de sesión
function showLoginDialog() {
    loginDialog.classList.remove('hidden');
}

// Ocultar diálogo de inicio de sesión
function hideLoginDialog() {
    loginDialog.classList.add('hidden');
}

// Mostrar bibliotecas públicas (mejorado para trabajar con usuarios reales)
async function showPublicLibraries() {
    try {
        console.log('Consultando usuarios en la base de datos...');

        // Verificar que supabaseClient esté inicializado correctamente
        if (!window.supabaseClient) {
            console.error('Error: Cliente de Supabase no está inicializado');
            showNotification('Error de conexión: El cliente de Supabase no está inicializado', 'error');
            return;
        }

        // Log del estado de la conexión
        console.log('Estado de la conexión Supabase:', !!window.supabaseClient);

        // Primero, intentar consultar desde la tabla 'users' (tabla estándar de perfiles)
        let { data: usersFromProfiles, error: profilesError } = await supabaseClient
            .from('users')
            .select('id, username')
            .order('username');

        console.log('Intento de consulta en tabla users:', {
            data: usersFromProfiles,
            error: profilesError
        });

        // Variable para almacenar los usuarios
        if (profilesError) throw profilesError;
        const users = usersFromProfiles || [];
        console.log('Usuarios obtenidos:', users);

        // Crear diálogo para mostrar usuarios
        const dialog = document.createElement('div');
        dialog.className = 'dialog-overlay';
        dialog.id = 'public-libraries-dialog';

        const dialogContent = document.createElement('div');
        dialogContent.className = 'dialog wider-dialog'; // Clase adicional para diálogo más ancho

        // Añadir título con descripción mejorada y estado de DB
        dialogContent.innerHTML = `
            <h2>Bibliotecas públicas</h2>
            <p class="library-info">Elegí una biblioteca para consultar sus personajes.</p>
            <div class="users-list"></div>
            <div class="dialog-buttons">
                <button id="close-public-libraries" class="button secondary">Cerrar</button>
            </div>
        `;

        const list = dialogContent.querySelector('.users-list');
        for (const user of users) {
            const mine = currentUser && user.id === currentUser.id;
            const item = document.createElement('div');
            item.className = mine ? 'user-item current-user' : 'user-item';
            item.dataset.userId = user.id;
            item.dataset.username = user.username || '';
            const name = document.createElement('span');
            name.className = 'user-name';
            name.textContent = (user.username || 'Usuario sin nombre') + (mine ? ' (Tú)' : '');
            const button = document.createElement('button');
            button.className = 'view-library-btn';
            button.textContent = 'Ver biblioteca';
            item.append(name, button);
            list.appendChild(item);
        }
        dialog.appendChild(dialogContent);
        document.body.appendChild(dialog);

        // Configurar eventos
        document.querySelectorAll('.view-library-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const userItem = btn.parentElement;
                const userId = userItem.dataset.userId;
                const username = userItem.dataset.username;

                console.log(`Cambiando a la biblioteca de usuario ID: ${userId}, Usuario: ${username}`);

                onHome = false;
                viewingUserId = userId;
                viewingUsername = username; // Guardar el nombre del usuario que estamos viendo

                await loadCharacters();
                updateUIForAuthState();
                dialog.remove();

                showNotification(`Viendo la biblioteca de ${username || 'otro usuario'}`);
            });
        });

        document.getElementById('close-public-libraries').addEventListener('click', () => {
            dialog.remove();
        });

    } catch (error){
        showNotification('No se pudieron cargar las bibliotecas.', 'error');
    }
}

// Cargar mi biblioteca
function loadMyLibrary() {
    if (currentUser) {
        viewingUserId = currentUser.id;
        viewingUsername = currentUser.username; // Estamos viendo nuestra propia biblioteca
        loadCharacters();
        updateUIForAuthState();
        showNotification('Cargando tu biblioteca');
    }
}
// El menú conserva los mismos controles en escritorio y en pantallas pequeñas.
const libraryToggle = document.getElementById('library-toggle');
const libraryNav = document.getElementById('library-nav');
const myLibraryBtn = document.getElementById('my-library-btn');
const narrowNav = window.matchMedia('(max-width: 920px)');

function setLibraryMenu(open = false) {
    const expanded = Boolean(currentUser && narrowNav.matches && open);
    libraryToggle.hidden = !currentUser || !narrowNav.matches;
    libraryToggle.setAttribute('aria-expanded',String(expanded));
    libraryNav.hidden = !currentUser || (narrowNav.matches && !expanded);
}

let onHome = true;
const home = document.getElementById('home');
const homeBtn = document.getElementById('home-btn');

function renderHomeRecent() {
    const list = document.getElementById('home-list');
    list.replaceChildren();
    if (onHome && currentUser && viewingUserId === currentUser.id) {
        const own = new Map(characters.filter(c => c.user_id === currentUser.id).map(c => [c.id,c]));
        for (const id of window.organizer?.recent() || []) {
            const c = own.get(id);
            if (!c) continue;
            const button = document.createElement('button');
            button.textContent = c.name || 'Sin nombre';
            button.onclick = () => {
                enterShelf();
                loadCharacterDetails(id,c.user_id);
            };
            list.append(button);
            if (list.childElementCount === 4) break;
        }
    }
    document.getElementById('home-recent').hidden = !list.childElementCount;
}

function enterShelf(view = '') {
    if (!currentUser) return;
    onHome = false;
    refreshLibraryMenu();
    window.scrollTo(0,0);
    if (viewingUserId !== currentUser.id) return loadMyLibrary();
    window.organizer?.clear();
    openFolder(null);
    if (view) {
        const select = document.getElementById('xview');
        select.value = view;
        select.dispatchEvent(new Event('input'));
    }
    document.getElementById('xq').focus({preventScroll:true});
}

function goHome() {
    if (!currentUser) return;
    onHome = true;
    if (viewingUserId !== currentUser.id) {
        viewingUserId = currentUser.id;
        viewingUsername = currentUser.username;
        loadCharacters().then(renderHomeRecent);
        updateUIForAuthState();
    } else refreshLibraryMenu();
    window.scrollTo(0,0);
    document.getElementById('home-title').focus({preventScroll:true});
}

homeBtn.onclick = goHome;
document.getElementById('home-brand').onclick = goHome;
document.getElementById('home-public').onclick = showPublicLibraries;
home.querySelectorAll('[data-shelf]').forEach(button => {
    button.onclick = () => enterShelf(button.dataset.shelf);
});

function refreshLibraryMenu() {
    home.hidden = !currentUser || !onHome;
    document.getElementById('shelves').hidden = !currentUser || onHome;
    homeBtn.setAttribute('aria-current',onHome ? 'page' : 'false');
    renderHomeRecent();
    setLibraryMenu();
    const mine = !onHome && currentUser && viewingUserId === currentUser.id;
    myLibraryBtn.setAttribute('aria-current',mine ? 'page' : 'false');
    publicLibrariesBtn.setAttribute('aria-current',mine || onHome ? 'false' : 'page');
}

libraryToggle.addEventListener('click',()=>setLibraryMenu(libraryNav.hidden));
narrowNav.addEventListener('change',()=>setLibraryMenu());
myLibraryBtn.addEventListener('click',()=>enterShelf());
libraryNav.addEventListener('click',e=>{
    if (e.target.closest('button')) setLibraryMenu();
});
document.addEventListener('keydown',e=>{
    if (e.key === 'Escape' && libraryToggle.getAttribute('aria-expanded') === 'true') {
        setLibraryMenu();
        libraryToggle.focus();
    }
});
function dismissLibraryMenu(e) {
    if (narrowNav.matches && !libraryNav.hidden && !e.target.closest('.library-bar')) setLibraryMenu();
}
document.addEventListener('pointerdown',dismissLibraryMenu);
document.addEventListener('focusin',dismissLibraryMenu);
