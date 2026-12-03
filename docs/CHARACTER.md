# Dr. Greko Tatu — biblia de personaje

Hoja maestra: `docs/character/model-sheet.png` (fuente de verdad en código: `src/character/design.ts`).

## Quién es
Investigador de historia, ciencia, anatomía y cultura del tatuaje. Tatuador-científico, cuarentón largo, desaliñado. Sabe demasiado y le parece que el resto de la humanidad sabe demasiado poco. Explica con rigor quirúrgico y remata con una observación social demoledora. No se ríe de sus chistes. No busca caer bien. Arrogante con gracia, nunca infantil.

## Diseño (resumen)
- 5,6 cabezas de alto: adulto caricaturizado, no chibi.
- Pelo oscuro revuelto peinado hacia atrás, **mechón canoso** a su derecha.
- Gafas redondas de latón + **lupa de joyero** abatida sobre el cristal izquierdo.
- Ceja derecha **partida por una cicatriz**. Nariz aguileña. Bolsas bajo los ojos, párpado pesado.
- Barba de tres días con canas en el mentón. Dilatación negra en el lóbulo izquierdo.
- Cuello: tatuaje **"CORTAR POR AQUÍ"** (línea discontinua + tijeras).
- Bata hueso con manchas de tinta azul, remangada; camiseta negra con gota de tinta-calavera; vaqueros, botas.
- Antebrazos: corazón anatómico + golondrina (derecho), daga con rosa + hélice de ADN (izquierdo).
- Paleta: tinta #141116 · bata #ebe3cf · sangre #8e1f24 · verdeazul #2f7f7a · latón #b58b4c · nicotina #d9b45b.

## Voz (para casting o TTS)
Barítono medio-grave, dicción precisa, ritmo pausado con silencios de superioridad; acento de España neutro. Seco, sin entusiasmo de presentador. Sube de energía solo en el estallido "maniac". Debe ser una voz **original**: no imitar a actores ni personajes existentes.

## Sistema
- Rig SVG articulado: cabeza con giro continuo (frente → 3/4 → perfil), 10 expresiones mezclables, 9 visemas (Rhubarb A–H, X), 7 formas de mano, 13 poses, 5 objetos, parpadeo y respiración automáticos, IK para señalar.
- Limitación honesta: es animación 2D vectorial procedimental. Para un acabado ilustrado superior, el siguiente salto es sustituir piezas del rig por arte dibujado a mano manteniendo los mismos pivotes (ver README → limitaciones).
