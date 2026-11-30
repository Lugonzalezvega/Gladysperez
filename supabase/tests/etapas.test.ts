// La migración de etapas mueve los clientes de etapas quitadas sin perder información.
import { expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const U1 = '11111111-1111-1111-1111-111111111111';
const DIR = join(__dirname, '..', 'migrations');

it('mueve las etapas antiguas y anota la anterior en Observación Gladys', async () => {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create publication supabase_realtime;
    insert into auth.users values ('${U1}');`);
  const archivos = readdirSync(DIR).filter((f) => f.endsWith('.sql')).sort();
  const ultima = archivos.findIndex((f) => f.includes('etapas_y_citas'));
  for (const f of archivos.slice(0, ultima)) await db.exec(readFileSync(join(DIR, f), 'utf8'));
  await db.exec(`insert into clients (user_id, nombre, etapa) values
    ('${U1}','A','Solo quiere información'), ('${U1}','B','Cita más adelante'), ('${U1}','C','No le interesa'),
    ('${U1}','D','Oferta Enviada'), ('${U1}','E','Cerrado'), ('${U1}','F','Cita Agendada')`);
  for (const f of archivos.slice(ultima)) await db.exec(readFileSync(join(DIR, f), 'utf8'));
  const filas = (await db.query<{ nombre: string; etapa: string; observacion_gladys: string }>(
    'select nombre, etapa, observacion_gladys from clients order by nombre',
  )).rows;
  expect(filas).toEqual([
    { nombre: 'A', etapa: 'Contactado', observacion_gladys: 'Solo quiere información' },
    { nombre: 'B', etapa: 'Contactado', observacion_gladys: 'Cita más adelante' },
    { nombre: 'C', etapa: 'Contactado', observacion_gladys: 'No le interesa' },
    { nombre: 'D', etapa: 'Reserva Enviada', observacion_gladys: '' },
    { nombre: 'E', etapa: 'Venta Realizada', observacion_gladys: '' },
    { nombre: 'F', etapa: 'Cita Agendada', observacion_gladys: '' },
  ]);
  await expect(db.query(`insert into clients (user_id, nombre, etapa) values ('${U1}','G','No le interesa')`)).rejects.toThrow();
}, 60_000);
