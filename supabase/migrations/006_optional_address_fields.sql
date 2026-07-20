-- Allow many families with incomplete address (e.g. only etapa filled).
-- Unique address applies ONLY when calle + manzana + lote + etapa are all non-empty.

alter table public.families drop constraint if exists families_unique_address;
drop index if exists public.families_unique_address;

create unique index families_unique_address
  on public.families (street, block, lot, stage)
  where street <> '' and block <> '' and lot <> '' and stage <> '';
