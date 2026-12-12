-- S2-02–07: authoritative schema. Apply explicitly to a new/test project first.
begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create function private.valid_specs(value jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(case when jsonb_typeof(value) = 'object' and jsonb_typeof(value->'applications') = 'array' then
    value - array['text','applications'] = '{}'::jsonb
    and jsonb_typeof(value->'text') = 'string' and length(value->>'text') <= 180
    and jsonb_array_length(value->'applications') <= 10
    and not exists (select 1 from jsonb_array_elements(value->'applications') a where jsonb_typeof(a) <> 'string' or length(a #>> '{}') not between 1 and 100)
    else false end, false)
$$;
create function private.valid_path(value text) returns boolean
language sql immutable set search_path = '' as $$
  select length(value) <= 200 and value ~ '^/(products(/[a-z0-9]+(-[a-z0-9]+)*)?|wholesale|our-farm|about|contact|privacy|terms|login|register)?$'
$$;
create function private.valid_metadata(value jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(value) = 'object' and value - 'surface' = '{}'::jsonb
    and (not (value ? 'surface') or value->>'surface' in ('navigation','product','wholesale','contact','auth')),false)
$$;
create function private.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Customer' check (length(full_name) between 2 and 100),
  company_name text not null default '' check (length(company_name) <= 120),
  phone text not null default '' check (length(phone) <= 30 and (phone = '' or (phone ~ '^[+0-9][0-9 ().-]*$' and length(regexp_replace(phone,'[^0-9]','','g')) between 7 and 15))),
  email text not null check (length(email) <= 254),
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;
create function private.handle_auth_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,full_name,company_name,email)
  values (new.id,
    case when length(trim(coalesce(new.raw_user_meta_data->>'full_name',''))) >= 2 then left(trim(new.raw_user_meta_data->>'full_name'),100) else 'Customer' end,
    left(coalesce(new.raw_user_meta_data->>'company_name',''),120),coalesce(new.email,''))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_auth_user();
create trigger on_auth_email_updated after update of email on auth.users for each row execute function private.handle_auth_user();
-- Existing accounts get customer only; never infer privileges from user metadata.
insert into public.profiles(id,full_name,company_name,email)
select id, case when length(trim(coalesce(raw_user_meta_data->>'full_name',''))) >= 2 then left(trim(raw_user_meta_data->>'full_name'),100) else 'Customer' end,
left(coalesce(raw_user_meta_data->>'company_name',''),120), coalesce(email,'') from auth.users on conflict (id) do nothing;
create trigger profiles_updated before update on public.profiles for each row execute function private.touch_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(), name text not null check (length(trim(name)) between 2 and 120),
  slug text not null unique check (length(slug) between 1 and 140 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_description text not null default '' check (length(short_description) <= 300),
  description text not null check (length(trim(description)) between 10 and 2000),
  category text not null check (category in ('Fresh mushrooms','Dried mushrooms','Mushroom powder','Value-added products')),
  image_url text not null default '' check (length(image_url) <= 2048 and (image_url = '' or image_url ~ '^/images/[a-zA-Z0-9_.-]+$' or image_url ~ '^https://[^[:space:]]+$')),
  image_alt text not null default '' check (length(image_alt) <= 180),
  image_caption text not null default 'Illustrative product photography' check (length(image_caption) <= 180),
  specifications jsonb not null default '{"text":"","applications":[]}' check (private.valid_specs(specifications)),
  packaging_information text not null default 'Available on request' check (length(packaging_information) <= 180),
  availability_status text not null default 'planned' check (availability_status in ('enquire','planned')),
  is_active boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (image_url = '' or length(trim(image_alt)) > 0)
);
create index products_public_category on public.products(category,name) where is_active;
create trigger products_updated before update on public.products for each row execute function private.touch_updated_at();

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('KNA-' || upper(replace(gen_random_uuid()::text,'-',''))),
  user_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('wholesale','contact')),
  contact_name text not null check (length(trim(contact_name)) between 2 and 100),
  company_name text not null default '' check (length(company_name) <= 120),
  business_type text not null default '' check (business_type in ('','Restaurant or hotel','Distributor','Wholesaler','Retailer','Cloud kitchen','Food processor','Institutional buyer','Other')),
  email text not null check (length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone text not null default '' check (length(phone) <= 30 and (phone = '' or (phone ~ '^[+0-9][0-9 ().-]*$' and length(regexp_replace(phone,'[^0-9]','','g')) between 7 and 15))),
  city text not null default '' check (length(city) <= 100), state text not null default '' check (length(state) <= 100),
  order_frequency text not null default 'To discuss' check (order_frequency in ('One-time','Weekly','Fortnightly','Monthly','To discuss')),
  additional_requirements text not null default '' check (length(additional_requirements) <= 1500),
  status text not null default 'new' check (status in ('new','contacted','qualified','quoted','converted','closed')),
  privacy_accepted_at timestamptz not null default now(), privacy_revision text not null default '2026-12-draft',
  request_key uuid not null unique, request_hash text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((kind = 'wholesale' and length(company_name) >= 2 and business_type <> '' and phone <> '' and length(city) >= 2 and length(state) >= 2) or (kind = 'contact' and length(additional_requirements) >= 10))
);
create index enquiries_owner_date on public.enquiries(user_id,created_at desc);
create index enquiries_status_date on public.enquiries(status,created_at desc);
create index enquiries_date on public.enquiries(created_at desc);
create trigger enquiries_updated before update on public.enquiries for each row execute function private.touch_updated_at();
create table public.enquiry_items (
  id uuid primary key default gen_random_uuid(), enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  product_id uuid references public.products(id) on delete restrict,
  product_name text not null check (length(product_name) between 1 and 120),
  quantity numeric(12,3) not null check (quantity > 0 and quantity <= 1000000),
  unit text not null check (unit in ('kg','g','boxes','units')),
  frequency text not null check (frequency in ('One-time','Weekly','Fortnightly','Monthly','To discuss')),
  created_at timestamptz not null default now(),
  check (product_id is not null or product_name = 'Other / to discuss')
);
create index enquiry_items_parent on public.enquiry_items(enquiry_id);
create index enquiry_items_product on public.enquiry_items(product_id);

create table public.activity_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null check (event_type in ('page_view','product_view','wholesale_view','enquiry_started','enquiry_submitted','whatsapp_clicked','user_registered','user_login')),
  session_id uuid not null, user_id uuid references public.profiles(id) on delete set null,
  page_path text not null check (private.valid_path(page_path)),
  product_id uuid references public.products(id) on delete set null,
  referrer_source text check (referrer_source in ('direct','search','social','referral')),
  metadata jsonb not null default '{}' check (private.valid_metadata(metadata)),
  dedupe_key text not null unique, created_at timestamptz not null default now(),
  check (event_type <> 'product_view' or product_id is not null)
);
create index activity_date on public.activity_events(created_at);
create index activity_type_date on public.activity_events(event_type,created_at);
create index activity_product_date on public.activity_events(product_id,created_at) where product_id is not null;
create index activity_user_date on public.activity_events(user_id,created_at) where user_id is not null;
create index activity_session_date on public.activity_events(session_id,created_at);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.enquiries enable row level security;
alter table public.enquiry_items enable row level security;
alter table public.activity_events enable row level security;
revoke all on public.profiles,public.products,public.enquiries,public.enquiry_items,public.activity_events from public,anon,authenticated;
grant select on public.products to anon,authenticated;
grant select on public.profiles,public.enquiries,public.enquiry_items to authenticated;
grant update(full_name,company_name,phone) on public.profiles to authenticated;
grant insert(name,slug,short_description,description,category,image_url,image_alt,image_caption,specifications,packaging_information,availability_status,is_active) on public.products to authenticated;
grant update(name,slug,short_description,description,category,image_url,image_alt,image_caption,specifications,packaging_information,availability_status,is_active) on public.products to authenticated;
grant update(status) on public.enquiries to authenticated;
grant all on public.profiles,public.products,public.enquiries,public.enquiry_items,public.activity_events to service_role;
create policy profiles_read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_admin()));
create policy profiles_self_update on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy products_public on public.products for select to anon using (is_active);
create policy products_authenticated on public.products for select to authenticated using (is_active or (select private.is_admin()));
create policy products_admin_insert on public.products for insert to authenticated with check ((select private.is_admin()));
create policy products_admin_update on public.products for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy enquiries_read on public.enquiries for select to authenticated using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy enquiries_admin_update on public.enquiries for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy enquiry_items_read on public.enquiry_items for select to authenticated using (exists (select 1 from public.enquiries e where e.id = enquiry_id));
-- No raw activity policies/grants for anon/authenticated; no direct enquiry/item writes.

create function public.create_enquiry(p_payload jsonb,p_user_id uuid default null,p_tracking jsonb default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare existing public.enquiries; saved public.enquiries; line jsonb; product public.products;
  payload_hash text; line_count integer; key_value uuid;
begin
  if jsonb_typeof(p_payload) <> 'object' or p_payload - array['kind','contact_name','company_name','business_type','email','phone','city','state','order_frequency','additional_requirements','privacy_accepted','request_key','items'] <> '{}'::jsonb
    or (p_payload->>'privacy_accepted') is distinct from 'true' then raise exception 'Invalid enquiry payload' using errcode = '22023'; end if;
  key_value := (p_payload->>'request_key')::uuid;
  if key_value is null then raise exception 'Missing request key' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(key_value::text,0));
  payload_hash := encode(sha256(convert_to((p_payload - 'request_key')::text || '|' || coalesce(p_user_id::text,'guest'),'UTF8')),'hex');
  select * into existing from public.enquiries where request_key = key_value;
  if found then
    if existing.request_hash <> payload_hash then raise exception 'Request key mismatch' using errcode = '23505'; end if;
    return jsonb_build_object('reference',existing.reference,'created_at',existing.created_at);
  end if;
  if jsonb_typeof(p_payload->'items') is distinct from 'array' then raise exception 'Items required' using errcode = '22023'; end if;
  line_count := jsonb_array_length(p_payload->'items');
  if (p_payload->>'kind' = 'wholesale' and line_count not between 1 and 10) or (p_payload->>'kind' = 'contact' and line_count <> 0) then raise exception 'Invalid item count' using errcode = '22023'; end if;
  insert into public.enquiries(user_id,kind,contact_name,company_name,business_type,email,phone,city,state,order_frequency,additional_requirements,request_key,request_hash)
  values (p_user_id,p_payload->>'kind',p_payload->>'contact_name',p_payload->>'company_name',p_payload->>'business_type',p_payload->>'email',p_payload->>'phone',p_payload->>'city',p_payload->>'state',p_payload->>'order_frequency',p_payload->>'additional_requirements',key_value,payload_hash) returning * into saved;
  for line in select * from jsonb_array_elements(p_payload->'items') loop
    if jsonb_typeof(line) <> 'object' or line - array['product_id','product_name','quantity','unit','frequency'] <> '{}'::jsonb then raise exception 'Invalid item' using errcode = '22023'; end if;
    product := null;
    if nullif(line->>'product_id','') is not null then
      select * into product from public.products where id = (line->>'product_id')::uuid and is_active for share;
      if not found then raise exception 'Product is not published' using errcode = '22023'; end if;
    end if;
    insert into public.enquiry_items(enquiry_id,product_id,product_name,quantity,unit,frequency)
    values (saved.id,product.id,coalesce(product.name,line->>'product_name'),(line->>'quantity')::numeric,line->>'unit',line->>'frequency');
  end loop;
  if p_tracking is not null and not exists(select 1 from public.profiles where id = p_user_id and role = 'admin') then
    if jsonb_typeof(p_tracking) <> 'object' or p_tracking - array['session_id','page_path'] <> '{}'::jsonb then raise exception 'Invalid tracking payload' using errcode = '22023'; end if;
    insert into public.activity_events(event_type,session_id,user_id,page_path,metadata,dedupe_key)
    values ('enquiry_submitted',(p_tracking->>'session_id')::uuid,p_user_id,p_tracking->>'page_path','{}','enquiry:' || saved.id::text);
  end if;
  return jsonb_build_object('reference',saved.reference,'created_at',saved.created_at);
end $$;

create function public.record_activity(p_event jsonb,p_user_id uuid default null) returns void
language plpgsql security invoker set search_path = '' as $$
declare kind text := p_event->>'event_type'; dedupe text;
begin
  if jsonb_typeof(p_event) <> 'object' or p_event - array['event_type','session_id','page_path','product_id','referrer_source','metadata'] <> '{}'::jsonb
    or kind not in ('page_view','product_view','wholesale_view','enquiry_started','whatsapp_clicked','user_registered','user_login') then raise exception 'Invalid event' using errcode = '22023'; end if;
  if p_user_id is not null and exists(select 1 from public.profiles where id = p_user_id and role = 'admin') then return; end if;
  if kind in ('user_registered','user_login') and p_user_id is null then return; end if;
  if nullif(p_event->>'product_id','') is not null and not exists(select 1 from public.products where id = (p_event->>'product_id')::uuid and is_active) then raise exception 'Invalid product' using errcode = '22023'; end if;
  -- At most one same event/path/product per session per minute; auth events once/session.
  dedupe := encode(sha256(convert_to(coalesce(p_event->>'session_id','') || '|' || coalesce(p_user_id::text,'guest') || '|' || kind || '|' || coalesce(p_event->>'page_path','') || '|' || coalesce(p_event->>'product_id','') || '|' || case when kind in ('user_registered','user_login') then 'auth' else floor(extract(epoch from now()) / 60)::text end,'UTF8')),'hex');
  insert into public.activity_events(event_type,session_id,user_id,page_path,product_id,referrer_source,metadata,dedupe_key)
  values (kind,(p_event->>'session_id')::uuid,p_user_id,p_event->>'page_path',(p_event->>'product_id')::uuid,p_event->>'referrer_source',coalesce(p_event->'metadata','{}'),dedupe)
  on conflict (dedupe_key) do nothing;
end $$;
create function public.purge_activity_events(p_days integer default 90) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare removed bigint;
begin
  if p_days not between 1 and 365 then raise exception 'Invalid retention' using errcode = '22023'; end if;
  delete from public.activity_events where created_at < now() - make_interval(days => p_days);
  get diagnostics removed = row_count; return removed;
end $$;

revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.valid_specs(jsonb), private.valid_path(text), private.valid_metadata(jsonb) to anon,authenticated,service_role;
revoke all on function public.create_enquiry(jsonb,uuid,jsonb), public.record_activity(jsonb,uuid), public.purge_activity_events(integer) from public,anon,authenticated;
grant execute on function public.create_enquiry(jsonb,uuid,jsonb), public.record_activity(jsonb,uuid), public.purge_activity_events(integer) to service_role;
commit;
