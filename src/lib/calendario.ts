// Evento de calendario (.ics) para agregar una cita al calendario del iPhone
// (o de cualquier teléfono/computadora) con recordatorios automáticos.

export interface Cita {
  id: string;
  titulo: string;
  inicio: Date;
  minutos?: number;
  descripcion?: string;
  lugar?: string;
}

const dosDig = (n: number) => String(n).padStart(2, '0');

/** 20261128T153000Z */
export function fechaIcs(d: Date): string {
  return `${d.getUTCFullYear()}${dosDig(d.getUTCMonth() + 1)}${dosDig(d.getUTCDate())}T${dosDig(d.getUTCHours())}${dosDig(d.getUTCMinutes())}00Z`;
}

function escapar(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Corta las líneas a 75 caracteres como pide el formato .ics. */
function plegar(linea: string): string {
  const partes: string[] = [];
  let resto = linea;
  while (resto.length > 74) {
    partes.push(resto.slice(0, 74));
    resto = ' ' + resto.slice(74);
  }
  partes.push(resto);
  return partes.join('\r\n');
}

/** Crea el contenido .ics con dos recordatorios: 1 día antes y 1 hora antes. */
export function crearIcs(c: Cita, ahora = new Date()): string {
  const fin = new Date(c.inicio.getTime() + (c.minutos ?? 60) * 60_000);
  const alarma = (antes: string, texto: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(texto)}`, `TRIGGER:-${antes}`, 'END:VALARM'];
  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gladys Perez//CRM//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${c.id}@gladysperez`,
    `DTSTAMP:${fechaIcs(ahora)}`,
    `DTSTART:${fechaIcs(c.inicio)}`,
    `DTEND:${fechaIcs(fin)}`,
    `SUMMARY:${escapar(c.titulo)}`,
    ...(c.descripcion ? [`DESCRIPTION:${escapar(c.descripcion)}`] : []),
    ...(c.lugar ? [`LOCATION:${escapar(c.lugar)}`] : []),
    ...alarma('P1D', `Mañana: ${c.titulo}`),
    ...alarma('PT1H', `En 1 hora: ${c.titulo}`),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lineas.map(plegar).join('\r\n') + '\r\n';
}

/**
 * Abre el evento para que el teléfono ofrezca "Agregar al calendario".
 * En iPhone se abre el archivo directamente (Safari muestra el evento con el
 * botón "Agregar"); en computadoras se descarga el archivo .ics.
 */
export function agregarAlCalendario(c: Cita): void {
  const archivo = new Blob([crearIcs(c)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(archivo);
  const esIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (esIos) {
    window.location.href = url;
  } else {
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cita.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
