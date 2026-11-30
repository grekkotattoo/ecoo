// GUION — Episodio piloto: "¿Qué pasaría si estornudaras por el culo?"
// Cada escena = segmentos de locución separados por pausas EXACTAS (silencio real insertado).
// `cues`: palabras clave -> nombre de evento visual/sonoro (sincronía al milisegundo).
module.exports = {
  id: 'EP_PILOTO_ESTORNUDO',
  title: '¿QUÉ PASARÍA SI ESTORNUDARAS POR EL CULO?',
  scenes: [
    {
      id: 's1', name: 'HOOK', lead: 0.30, tail: 0.10,
      segments: [
        { id: 's1a', text: 'Tu cuerpo tiene dos salidas de emergencia...', pauseAfter: 0.3 },
        { id: 's1b', text: 'pero la evolución cometió un error fatal si alguna vez estornudas por la de atrás.' },
      ],
      cues: { emergencia: 'terror', fatal: 'fatal', estornudas: 'estornudas', 'atrás': 'atras' },
    },
    {
      id: 's2', name: 'PRESION', lead: 0.10, tail: 0.15,
      segments: [
        { id: 's2a', text: 'Primero sentirías un cosquilleo traicionero.', pauseAfter: 0.2 },
        { id: 's2b', text: 'Después, una presión interna capaz de cancelar tu contrato con la gravedad.' },
      ],
      cues: { cosquilleo: 'cosquilleo', 'presión': 'presion', cancelar: 'cancelar', gravedad: 'gravedad' },
    },
    {
      id: 's3', name: 'DESPEGUE', lead: 0.45, tail: 0.15,
      segments: [
        { id: 's3a', text: '¡AAAACHÚÚÚS!', display: '¡ACHÚÚÚS!', pauseAfter: 0.2 },
        { id: 's3b', text: 'Felicidades: acabas de inventar la propulsión hipersónica barata. La NASA quiere tu patente, pero tu salón ya no existe.' },
      ],
      cues: { '¡achúúús!': 'boom', 'felicidades:': 'sky', 'hipersónica': 'mach', nasa: 'nasa', 'salón': 'salon' },
    },
    {
      id: 's4', name: 'ORBITA', lead: 0.35, tail: 0.15,
      segments: [
        { id: 's4', text: 'Ahora orbitas la Tierra sin traje, sin oxígeno... y sin dignidad. Tu familia ya ha puesto tu habitación en alquiler.' },
      ],
      cues: { 'tierra': 'tierra', 'dignidad.': 'dignidad', 'alquiler.': 'alquiler', familia: 'familia' },
    },
    {
      id: 's5', name: 'DILEMA_CTA', lead: 0.15, tail: 0.15,
      segments: [
        { id: 's5', text: 'Antes de que se quede sin aire, dime en comentarios: ¿qué sería más letal? ¿Estornudar así en un ascensor lleno... o en mitad de la cena de Navidad?' },
      ],
      cues: { comentarios: 'comentarios', 'letal?': 'letal', ascensor: 'ascensor', 'navidad?': 'navidad' },
      banner: '¿PEOR EN ASCENSOR O CENA FAMILIAR?',
    },
    {
      id: 's6', name: 'GIRO_BUCLE', lead: 0.10, tail: 2.70,
      segments: [
        { id: 's6a', text: 'Aunque lo verdaderamente aterrador...', pauseAfter: 0.4 },
        { id: 's6b', text: 'es que acaba de notar otro cosquilleo.' },
      ],
      cues: { aterrador: 'aterrador', otro: 'otro', 'cosquilleo.': 'cosquilleo2' },
    },
  ],
  // Palabras resaltadas en rojo alarma (el resto de palabra activa va en amarillo neón)
  redWords: ['estornudas', 'gravedad', 'achúúús', 'sin', 'dignidad', 'ascensor', 'navidad', 'otro', 'cosquilleo'],
  redPhrases: [['sin', 'dignidad'], ['otro', 'cosquilleo']],
  yellowKeywords: ['emergencia', 'fatal', 'presión', 'hipersónica', 'nasa', 'salón', 'alquiler', 'letal', 'aterrador', 'cosquilleo', 'traicionero', 'comentarios'],
};
