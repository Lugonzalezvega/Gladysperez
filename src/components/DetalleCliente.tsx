import { useEffect, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { almacen } from '../data/store.ts';
import { agregarAlCalendario } from '../lib/calendario.ts';
import type { Cliente } from '../lib/tipos.ts';

/** "2026-11-28T15:30" en hora local, para el campo de fecha y hora. */
export function aLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Nota libre de Gladys sobre el cliente; se guarda al salir del campo. */
export function ObservacionGladys({ c }: { c: Cliente }) {
  const [texto, setTexto] = useState(c.observacion_gladys ?? '');
  useEffect(() => setTexto(c.observacion_gladys ?? ''), [c.observacion_gladys]);
  const guardar = () => {
    if (texto !== (c.observacion_gladys ?? '')) void almacen.guardar('clients', { id: c.id, observacion_gladys: texto });
  };
  return (
    <details className="rounded-xl bg-stone-100 px-3 py-2 dark:bg-stone-800" open={!!c.observacion_gladys || undefined}>
      <summary className="cursor-pointer text-sm font-medium">Observación Gladys</summary>
      <textarea
        className="campo mt-2 min-h-[80px] !text-sm"
        maxLength={4000}
        placeholder="Escribe aquí lo que conversaste con el cliente…"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardar}
      />
    </details>
  );
}

function tituloCita(c: Cliente) {
  return `Cita con ${c.nombre || 'cliente'}${c.propiedad_interes ? ` · ${c.propiedad_interes}` : ''}`;
}

/** Guarda la cita en el cliente y la deja también en la Agenda de la app. */
async function guardarCita(c: Cliente, local: string) {
  const fecha = local ? new Date(local) : null;
  await almacen.guardar('clients', { id: c.id, cita_en: fecha ? fecha.toISOString() : null });
  const tarea = almacen.filas('tasks').find((t) => t.client_id === c.id && t.tipo === 'Muestra de propiedad' && !t.hecha);
  if (!fecha) {
    if (tarea) almacen.borrar('tasks', tarea.id);
    return;
  }
  await almacen.guardar('tasks', {
    ...(tarea ? { id: tarea.id } : {}),
    tipo: 'Muestra de propiedad',
    texto: tituloCita(c),
    fecha: local.slice(0, 10),
    hora: local.slice(11, 16),
    client_id: c.id,
  });
}

/** Fecha y hora de la cita (solo en "Cita Agendada") + botón al calendario del teléfono. */
export function CitaCliente({ c }: { c: Cliente }) {
  const valor = aLocal(c.cita_en);
  return (
    <div className="space-y-2 rounded-xl bg-amber-50 px-3 py-2 dark:bg-amber-950/40">
      <label className="block">
        <span className="text-sm font-medium">Fecha y hora de la cita</span>
        <input
          type="datetime-local"
          className="campo mt-1 !py-1.5 !text-sm"
          value={valor}
          onChange={(e) => void guardarCita(c, e.target.value)}
        />
      </label>
      <button
        type="button"
        className="btn-secundario w-full !min-h-[38px] !text-sm"
        disabled={!c.cita_en}
        onClick={() =>
          c.cita_en &&
          agregarAlCalendario({
            id: c.id,
            titulo: tituloCita(c),
            inicio: new Date(c.cita_en),
            descripcion: [c.telefono && `Teléfono: +${c.telefono}`, c.observacion_gladys].filter(Boolean).join('\n'),
          })
        }
      >
        <CalendarPlus className="h-4 w-4" /> Agregar al calendario del iPhone
      </button>
      {c.cita_en && <p className="text-xs text-stone-500">Te avisará un día antes y una hora antes. También aparece en Agenda.</p>}
    </div>
  );
}
