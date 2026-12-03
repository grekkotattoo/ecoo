# Dr. Greko Tatu — biblia de personaje

Hoja maestra: `docs/character/model-sheet.png` (fuente de verdad en código: `src/character/design.ts`).

## Quién es
Investigador de historia, ciencia, anatomía y cultura del tatuaje. Tatuador-científico, cuarentón largo, desaliñado. Sabe demasiado y le parece que el resto de la humanidad sabe demasiado poco. Explica con rigor quirúrgico y remata con una observación social demoledora. No se ríe de sus chistes. No busca caer bien. Arrogante con gracia, nunca infantil.

## Diseño (resumen) — v2 (look "Greko")
- 5,6 cabezas de alto: adulto caricaturizado, no chibi.
- **Gorra negra siempre puesta** (con "G"); pelo **castaño liso despeinado** asomando por debajo y por la nuca.
- **Ojos verde oliva**, párpado pesado. Nariz con **un aro dorado en cada fosa**; aros dorados en las orejas.
- Barba corta castaña + perilla, bigote fino.
- **Bata blanca de doctor abierta**, mangas largas con puño negro asomando; debajo todo negro: sudadera con capucha y cordones blancos, cargo negro, zapatillas blancas.
- Dos cadenas de oro con cruz, reloj dorado; **máquina de tatuar en el bolsillo del pecho**.
- Sin gafas, sin lupa, sin mechón canoso, sin cicatriz en la ceja, sin tatuaje en el cuello.
- Paleta: tinta #151215 · piel #f1b07c · bata #f6f7f9 · negro #2a2a30/#1c1c21 · pelo #6b3b1d · barba #4a2914 · iris #6b7a2c · oro #f7b632.

## Voz (para casting o TTS)
Barítono medio-grave, dicción precisa, ritmo pausado con silencios de superioridad; acento de España neutro. Seco, sin entusiasmo de presentador. Sube de energía solo en el estallido "maniac". Debe ser una voz **original**: no imitar a actores ni personajes existentes.

## Sistema
- Rig SVG articulado: cabeza con giro continuo (frente → 3/4 → perfil), 10 expresiones mezclables, 9 visemas (Rhubarb A–H, X), 7 formas de mano, 13 poses, 5 objetos, parpadeo y respiración automáticos, IK para señalar.
- Limitación honesta: es animación 2D vectorial procedimental. Para un acabado ilustrado superior, el siguiente salto es sustituir piezas del rig por arte dibujado a mano manteniendo los mismos pivotes (ver README → limitaciones).
