# Copipedia

Aplicación web en español para organizar bibliotecas de personajes. Cada ficha reúne identidad, apariencia, voz, emociones, personalidad, familia, habilidades, historia y galería.

## Ejecución local

El cliente usa HTML, CSS y JavaScript sin compilación. Desde la raíz del repositorio, con Python 3 instalado, ejecutá

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abrí http://localhost:8000 en un navegador moderno. Para producción usá HTTPS y serví la aplicación desde la raíz del dominio. Los identificadores de los vínculos usan Web Crypto. Supabase JS y Font Awesome se cargan desde CDN.

Para trabajar con datos de prueba, configurá antes una copia de `src/supabase-config.js` con la URL y clave pública del proyecto de pruebas. El navegador nunca debe recibir una clave de servicio. La aplicación requiere una cuenta de Supabase Auth y una base ya configurada. Este repositorio no incluye un esquema completo para inicializar una base vacía.

## Supabase

- `users` alimenta las bibliotecas públicas. El inicio de sesión también contempla `profiles`.
- `folders` organiza las carpetas por `user_id` y `parent_id`.
- `characters` incluye `user_id`, `folder_id`, `order_index` y los campos de la ficha. Los permisos de lectura y edición deben aplicarse también en la base mediante RLS.
- Las listas `gallery`, `family_bonds` y `unique_skills` se manejan como arreglos. Los campos `personality`, `warrior_types`, `elements` y `subelements` son objetos. El cliente admite datos antiguos serializados una o dos veces. Si el formato no se reconoce, detiene la apertura para evitar guardar valores vacíos sobre información existente.

### Activar el borrado recíproco

1. En una copia de prueba con respaldo, revisá que `public.characters` tenga las columnas `id`, `user_id` y `family_bonds`. Verificá que la función existente `add_reciprocal_family_bond` conserve el objeto completo que recibe en `new_bond`, incluido `pairId`.
2. Ejecutá el contenido de [supabase/reciprocal-bonds.sql](supabase/reciprocal-bonds.sql) en el editor SQL con el rol propietario de la tabla. El script instala dos funciones y un trigger. No migra ni elimina datos existentes durante la instalación.
3. Probá el cliente actualizado con el procedimiento de abajo. Una vez comprobado el comportamiento, repetí la instalación en el proyecto de destino antes de publicar el cliente.

Al guardar una eliminación, el trigger comprueba que la ficha de origen pertenece al usuario autenticado y busca en el destino un único vínculo que apunte al origen con el mismo `pairId`. Ambos cambios se ejecutan en la misma transacción. Cada dirección conserva sus notas y métricas independientes. En vínculos antiguos sin ese identificador se exige un único vínculo histórico por lado y los formatos de ID numérico y numérico con sufijo `-r`. Los casos ambiguos quedan para revisión manual. El trigger se aplica al quitar un vínculo, no al eliminar una ficha completa.

La creación inversa sigue dependiendo de la RPC existente y ocurre después de guardar el origen. Si falla, la aplicación muestra un aviso. Para desactivar solo el borrado recíproco se puede ejecutar `drop trigger if exists copipedia_remove_inverse_bond on public.characters;`. Esto no recupera vínculos ya eliminados.

### Prueba de integración en una base de prueba

- Creá dos personajes A y B en cuentas distintas. Agregá dos vínculos diferentes de A hacia B. Guardá y verificá que cada pareja comparta un identificador distinto y que los cuatro registros tengan ID propio.
- Quitá un vínculo desde A y descartá la edición. Volvé a abrir ambas fichas. Deben conservar ambos vínculos.
- Repetí y guardá. Volvé a abrir B y comprobá que solo desapareció la pareja elegida. Editá la nota del vínculo restante y verificá que la nota de A no haya cambiado.
- Quitá el vínculo que queda desde B y verificá el resultado en A. Probá también un vínculo solo de texto y una pareja histórica sin `pairId`. Si hay varios candidatos históricos, ninguna entrada del destino debe borrarse.

## Organización del código

- `index.html` y `styles.css` definen las vistas. El orden de los elementos `.book-page` determina la numeración y los límites de navegación.
- `src/globals.js`, `src/main.js` y `src/auth.js` gestionan estado, eventos y sesión.
- `src/characters.js`, `src/ui.js` y `src/folders.js` gestionan el listado, los retratos y las carpetas. Primero se consultan los datos mínimos. Los retratos cercanos se piden en lotes de hasta 12 y cada ficha completa se consulta al abrirla. Las imágenes existentes conservan su formato y resolución.
- `src/book.js` normaliza los datos y crea el borrador. Guardar persiste las modificaciones. Crear y borrar fichas, moverlas o reordenarlas son acciones independientes.
- `src/family-bonds.js`, `src/gallery.js`, `src/skills.js` y `src/unique-skills.js` gestionan las secciones específicas. El antiguo campo `relations` permanece intacto en la base.

## Pruebas de interfaz

Desde la raíz del proyecto con Node.js 22 y Edge en Windows ejecutá

```sh
node tests/run.cjs
```

Para usar otro navegador Chromium, definí la variable de entorno `BROWSER` con la ruta del ejecutable. El servidor de prueba escucha únicamente en la interfaz local, omite la configuración de Supabase y usa datos simulados. El resultado esperado es `PASS 30`. Estas pruebas no ejecutan el SQL ni validan políticas de acceso reales.
