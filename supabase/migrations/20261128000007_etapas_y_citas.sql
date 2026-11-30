-- =====================================================================
-- Gladys Pérez — etapas finales del tablero, observación y cita
-- Etapas: Nuevo, Contactado, Cita Agendada, Reserva Enviada, Venta Realizada.
-- Los clientes en etapas que se quitan pasan a "Contactado" y su etapa
-- anterior queda anotada en "Observación Gladys" (no se pierde nada).
-- =====================================================================

alter table public.clients add column if not exists observacion_gladys text not null default ''
  check (char_length(observacion_gladys) <= 4000);
alter table public.clients add column if not exists cita_en timestamptz;

alter table public.clients drop constraint if exists clients_etapa_check;

update public.clients
   set observacion_gladys = concat_ws(E'\n', nullif(observacion_gladys, ''), etapa),
       etapa = 'Contactado'
 where etapa in ('Solo quiere información', 'Cita más adelante', 'No le interesa');
update public.clients set etapa = 'Reserva Enviada' where etapa = 'Oferta Enviada';
update public.clients set etapa = 'Venta Realizada' where etapa = 'Cerrado';

alter table public.clients add constraint clients_etapa_check
  check (etapa in ('Nuevo','Contactado','Cita Agendada','Reserva Enviada','Venta Realizada'));
