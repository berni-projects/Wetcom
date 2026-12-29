// ¿El texto es una idea? Descarta saludos, risas, pruebas y teclazos al azar.
// No juzga si la idea es buena: cualquier otra cosa pasa.
function esIdea(texto) {
  const charla = /^(hola|chau|buenas|buenos|dias|tardes|noches|gracias|como|estas|que|tal|todo|bien|si|no|ok|xd|lol|test|testing|probando|prueba|nada|a+|(ja|je|ji|ha)+j?)$/;
  const palabras = (texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) || [])
    .filter(p => !charla.test(p) && !/^\d+$/.test(p));
  const reales = palabras.filter(p =>
    p.length >= 3 && /[aeiouy]/.test(p) &&
    !/(.)\1{3}|[^aeiouy0-9]{5}|asd|sdf|dfg|fgh|ghj|hjk|jkl|qwe|zxc/.test(p));
  return reales.length > 0 && reales.length * 2 >= palabras.filter(p => p.length >= 3).length;
}
