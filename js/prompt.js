// Arma el prompt para que una IA (ChatGPT, Gemini, Claude…) escriba preguntas que el juego sabe importar.
// Va corto a propósito: cada línea evita un error que ya se vio (artículos inventados, dos correctas,
// la buena siempre más larga, texto fuera del JSON).

export const TIPOS = {
  mixto: 'Mezcla, en partes parecidas: artículo o plazo exacto, concepto doctrinal y caso práctico breve.',
  articulo: 'Todas preguntan qué dice un artículo, qué plazo fija o qué autoridad es competente.',
  concepto: 'Todas preguntan conceptos doctrinales: definiciones, clasificaciones, diferencias y autores.',
  caso: 'Todas plantean un caso práctico de dos líneas y preguntan qué figura, artículo o solución aplica.',
};
export const DIFICULTADES = {
  mixta: 'Reparte: 40 % fácil (1), 40 % media (2), 20 % difícil (3).',
  1: 'Todas fáciles (1): lo que cualquiera que leyó una vez debe saber.',
  2: 'Todas de dificultad media (2): exigen distinguir figuras parecidas.',
  3: 'Todas difíciles (3): excepciones, requisitos exactos o casos frontera.',
};
export const MATERIAS = ['Derecho Constitucional', 'Introducción al Estudio del Derecho', 'Derecho Civil', 'Derecho Penal', 'Amparo', 'Derecho Romano',
  'Teoría del Estado', 'Derecho Procesal', 'Derecho Administrativo', 'Derecho Mercantil', 'Derecho Laboral', 'Derecho Fiscal', 'Propiedad Intelectual', 'Derecho Internacional', 'Derechos Humanos', 'Argumentación Jurídica'];

export function armaPrompt({ materia, tema, cantidad = 10, tipo = 'mixto', dificultad = 'mixta', humor = true, apuntes = '', evitar = [] }) {
  apuntes = apuntes.trim();
  const reglas = [
    apuntes
      ? 'Básate SOLO en <apuntes>. Si algo no está ahí, no lo preguntes.'
      : 'Usa solo Derecho mexicano vigente y doctrina que puedas atribuir con certeza. NUNCA inventes artículos, tesis, autores ni citas. Si puedes buscar en internet, confirma cada artículo en diputados.gob.mx o dof.gob.mx.',
    'Si dudas de un dato, o si pudo cambiar con una reforma reciente, pon "verificar": true en esa pregunta.',
    'Cada pregunta tiene 4 opciones y UNA sola correcta, que va SIEMPRE en primer lugar (el juego las baraja).',
    'Las incorrectas son confusiones reales de estudiantes y miden casi lo mismo que la correcta. Prohibido «todas las anteriores» y «ninguna de las anteriores».',
    'Máximos: pregunta, 180 caracteres; opción, 90; explicación, 160.',
    'En "fundamento" va artículo, párrafo o fracción y ley abreviada («Art. 14, párr. 1, CPEUM»), o autor y obra si es doctrina.',
    'No repitas una misma idea con otras palabras.',
  ];
  if (humor) reglas.push('En una de cada tres usa una situación cotidiana mexicana con humor blanco (la tanda, el tianguis, la vecina), sin burlarte de personas ni de grupos.');
  return [
    'Eres docente de Derecho en México y escribes preguntas de opción múltiple para un juego de clase.',
    apuntes ? `\n<apuntes>\n${apuntes}\n</apuntes>` : '',
    `\n<tarea>\nEscribe ${cantidad} preguntas de ${materia}${tema ? ` sobre: ${tema}` : ''}.\n${TIPOS[tipo]}\n${DIFICULTADES[dificultad]}\n</tarea>`,
    `\n<reglas>\n${reglas.map((r, i) => `${i + 1}. ${r}`).join('\n')}\n</reglas>`,
    evitar.length ? `\n<ya_existen>\nNo repitas estas:\n${evitar.map(p => '- ' + p.slice(0, 110)).join('\n')}\n</ya_existen>` : '',
    `\n<formato>\nResponde ÚNICAMENTE con un JSON válido, sin nada antes ni después:\n{"titulo":"título corto","materia":"${materia}","preguntas":[{"pregunta":"","opciones":["correcta","incorrecta","incorrecta","incorrecta"],"fundamento":"","explicacion":"","tema":"","dificultad":1,"verificar":false}]}\n</formato>`,
  ].filter(Boolean).join('\n');
}
