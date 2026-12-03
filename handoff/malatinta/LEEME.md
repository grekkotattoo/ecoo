# Entrega para MALA TINTA — Greko v2 + sets mejorados

Pega esto en la sesión de Claude Code de MALA TINTA (no hace falta que relea nada):

> Aplica el parche del nuevo personaje y sets. Ejecuta:
> ```
> git fetch origin ccr-c6fc0149-hgxs3f
> git show FETCH_HEAD:handoff/malatinta/greko-v2.patch > /tmp/greko-v2.patch
> git am --3way /tmp/greko-v2.patch
> npx tsc --noEmit && npm run validate -- episodes/EP000-prueba
> ```
> Si `git am` falla por conflicto: `git am --abort` y avísame. No cambies nada más.
> El diseño nuevo manda: lee solo `docs/CHARACTER.md` (sección Diseño) y `CONTINUITY` en `src/character/design.ts`.

## Qué cambia (API intacta: mismas poses, expresiones, visemas, props, ids de sets y huecos)
- `src/character/{design.ts,GrekoTatu.tsx,parts.tsx}`: gorra negra, pelo castaño liso, ojos oliva, aros en nariz y orejas, barba corta, bata blanca abierta, ropa negra, cadenas, máquina en el bolsillo.
- `src/sets/{primitives.tsx,catalog.tsx}`: atmósfera común (suciedad, haz de luz con polvo animado, profundidad, viñeta), marcos con remaches/pinzas/cinta/chinchetas, láminas flash dibujadas y neón con halo en el estudio.
- `src/scenes/SceneView.tsx`, `src/compositions/{SetsGallery,CharacterSheet}.tsx`, `docs/CHARACTER.md`, hojas regeneradas.

Base: commit `0ea700c` de `ccr-1ebd90b6-o5mzsk`. Previews: `preview_personaje.png`, `preview_sets.png`.
