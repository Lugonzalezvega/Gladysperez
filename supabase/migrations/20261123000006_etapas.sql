-- =====================================================================
-- Gladys en el Valle — nuevas etapas del cliente
-- Agrega: "Solo quiere información", "Cita más adelante" y "No le interesa".
-- =====================================================================

alter table public.clients drop constraint if exists clients_etapa_check;
alter table public.clients add constraint clients_etapa_check
  check (etapa in ('Nuevo','Contactado','Solo quiere información','Cita más adelante',
                   'Cita Agendada','Oferta Enviada','Cerrado','No le interesa'));
