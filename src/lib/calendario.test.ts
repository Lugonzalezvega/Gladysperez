import { describe, expect, it } from 'vitest';
import { crearIcs, fechaIcs } from './calendario.ts';

describe('evento de calendario', () => {
  it('crea la cita con dos recordatorios', () => {
    const ics = crearIcs(
      { id: 'c1', titulo: 'Cita con Ana, Casa Tumbaco', inicio: new Date('2026-12-01T20:30:00Z'), descripcion: 'Tel\nNota' },
      new Date('2026-11-28T10:00:00Z'),
    );
    expect(ics).toContain('DTSTART:20261201T203000Z');
    expect(ics).toContain('DTEND:20261201T213000Z');
    expect(ics).toContain('SUMMARY:Cita con Ana\\, Casa Tumbaco');
    expect(ics).toContain('DESCRIPTION:Tel\\nNota');
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('TRIGGER:-PT1H');
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });
  it('formatea fechas en UTC', () => {
    expect(fechaIcs(new Date('2026-01-05T03:04:00Z'))).toBe('20260105T030400Z');
  });
});
