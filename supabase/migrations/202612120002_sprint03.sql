begin;
-- Raw events remain inaccessible to authenticated clients. These small reporting
-- functions need definer privileges, but check the trusted database role first.
alter table public.activity_events drop constraint activity_events_referrer_source_check;
alter table public.activity_events add constraint activity_events_referrer_source_check
  check (referrer_source in ('direct','search','social','referral','campaign','other'));

create function public.admin_analytics(p_days integer default 30, p_top integer default 5)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare first_day date; last_day date; start_at timestamptz; end_at timestamptz; result jsonb;
begin
  if not coalesce(private.is_admin(),false) then raise exception 'Administrator required' using errcode='42501'; end if;
  if p_days is null or p_days not in (7,30,90) or p_top is null or p_top not between 1 and 20 then
    raise exception 'Invalid reporting parameters' using errcode='22023'; end if;
  last_day := (now() at time zone 'Asia/Kolkata')::date;
  first_day := last_day - (p_days - 1);
  start_at := first_day::timestamp at time zone 'Asia/Kolkata';
  end_at := (last_day + 1)::timestamp at time zone 'Asia/Kolkata';
  with events as materialized (
    select * from public.activity_events where created_at >= start_at and created_at < end_at
  ), leads as materialized (
    select * from public.enquiries where created_at >= start_at and created_at < end_at
  ), submitted as (
    select e.* from events e join leads l on e.dedupe_key = 'enquiry:' || l.id::text
    where e.event_type='enquiry_submitted'
  ), sessions as (
    select session_id,min(created_at) as entered from events group by session_id
  ), interacted as (
    select s.session_id,min(e.created_at) as interacted from sessions s join events e using(session_id)
    where e.event_type in ('product_view','wholesale_view') and e.created_at >= s.entered group by s.session_id
  ), started as (
    select i.session_id,min(e.created_at) as started from interacted i join events e using(session_id)
    where e.event_type='enquiry_started' and e.created_at >= i.interacted group by i.session_id
  ), finished as (
    select distinct s.session_id from started s join submitted e using(session_id) where e.created_at >= s.started
  ), days as (
    select first_day + n as day from generate_series(0,p_days - 1) n
  ), daily as (
    select (created_at at time zone 'Asia/Kolkata')::date as day,
      count(distinct session_id) as sessions,
      count(*) filter(where event_type='page_view') as pages,
      count(*) filter(where event_type='product_view') as products
    from events group by 1
  ), first_sources as (
    select distinct on(session_id) session_id,referrer_source from events order by session_id,created_at,id
  ), source_counts as (
    select case referrer_source when 'search' then 'Organic search' when 'social' then 'Social'
      when 'referral' then 'Referral' when 'campaign' then 'Campaign' when 'other' then 'Other'
      else 'Direct or unknown' end as name,count(*) as value from first_sources group by 1
  ), popular as (
    select p.id,p.name,count(*) as value from events e join public.products p on p.id=e.product_id
    where e.event_type='product_view' group by p.id,p.name order by value desc,p.id limit p_top
  ), funnel as (
    select 1 as step,'Tracked sessions' as name,count(*) as value from sessions union all
    select 2,'Product or wholesale interaction',count(*) from interacted union all
    select 3,'Enquiry started',count(*) from started union all
    select 4,'Enquiry submitted',count(*) from finished
  ), statuses as (
    select status as name,count(*) as value from leads group by status
  ), businesses as (
    select coalesce(nullif(business_type,''),'Not specified') as name,count(*) as value from leads group by 1
  ), lead_products as (
    select i.product_name as name,count(distinct l.id) as value from leads l join public.enquiry_items i on i.enquiry_id=l.id group by i.product_name
  )
  select jsonb_build_object(
    'dateRange',jsonb_build_object('range',p_days::text || 'd','from',start_at,'to',end_at),
    'reportingTimezone','Asia/Kolkata','generatedAt',now(),
    'visitors',(select count(*) from sessions),
    'pageViews',(select count(*) from events where event_type='page_view'),
    'productViews',(select count(*) from events where event_type='product_view'),
    'users',(select count(*) from public.profiles where role='customer' and created_at>=start_at and created_at<end_at),
    'enquiries',(select count(*) from leads),
    'conversion',(select round(100.0 * (select count(distinct session_id) from submitted) / nullif(count(*),0),2) from sessions),
    'traffic',(select jsonb_agg(jsonb_build_object('date',d.day,'visitors',coalesce(v.sessions,0),'pageViews',coalesce(v.pages,0),'productViews',coalesce(v.products,0)) order by d.day) from days d left join daily v using(day)),
    'products',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'value',value) order by value desc,id) from popular),'[]'::jsonb),
    'sources',coalesce((select jsonb_agg(jsonb_build_object('name',name,'value',value) order by value desc,name) from source_counts),'[]'::jsonb),
    'funnel',(select jsonb_agg(jsonb_build_object('name',name,'value',value,'percentage',round(100.0 * value / nullif((select count(*) from sessions),0),2)) order by step) from funnel),
    'enquiryStatus',coalesce((select jsonb_agg(jsonb_build_object('name',name,'value',value) order by name) from statuses),'[]'::jsonb),
    'enquiryBusinessTypes',coalesce((select jsonb_agg(jsonb_build_object('name',name,'value',value) order by value desc,name) from businesses),'[]'::jsonb),
    'enquiryProducts',coalesce((select jsonb_agg(jsonb_build_object('name',name,'value',value) order by value desc,name) from lead_products),'[]'::jsonb),
    'enquiryTrend',(select jsonb_agg(jsonb_build_object('date',d.day,'value',(select count(*) from leads l where (l.created_at at time zone 'Asia/Kolkata')::date=d.day)) order by d.day) from days d),
    'availability',jsonb_build_object('oldestEvent',(select min(created_at) from public.activity_events),
      'limitations','Optional consented identifiers; today is partial. Retention, blockers and disabled tracking limit coverage. Enquiries include contact messages, not orders.')
  ) into result;
  return result;
end $$;

create function public.admin_activity(p_days integer default 30,p_page integer default 1,p_page_size integer default 20,p_type text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare start_at timestamptz; end_at timestamptz; result jsonb;
begin
  if not coalesce(private.is_admin(),false) then raise exception 'Administrator required' using errcode='42501'; end if;
  if p_days is null or p_days not in (7,30,90) or p_page is null or p_page not between 1 and 10000
    or p_page_size is null or p_page_size not between 1 and 100 or
    (p_type is not null and p_type not in ('user_registered','enquiry_submitted','product_view','whatsapp_clicked')) then
    raise exception 'Invalid activity parameters' using errcode='22023'; end if;
  end_at := (((now() at time zone 'Asia/Kolkata')::date + 1)::timestamp at time zone 'Asia/Kolkata');
  start_at := (((now() at time zone 'Asia/Kolkata')::date - (p_days - 1))::timestamp at time zone 'Asia/Kolkata');
  with entries as (
    select id,created_at,'user_registered'::text as type,'New customer registration'::text as label from public.profiles where role='customer' and created_at>=start_at and created_at<end_at
    union all select id,created_at,'enquiry_submitted','Enquiry received' from public.enquiries where created_at>=start_at and created_at<end_at
    union all select id,created_at,event_type,case event_type when 'product_view' then 'Product viewed' else 'WhatsApp opened' end from public.activity_events
      where event_type in ('product_view','whatsapp_clicked') and created_at>=start_at and created_at<end_at
  ), filtered as (select * from entries where p_type is null or type=p_type),
  paged as (select * from filtered order by created_at desc,type,id limit p_page_size offset (p_page-1)*p_page_size)
  select jsonb_build_object('items',coalesce((select jsonb_agg(jsonb_build_object('id',type || ':' || id::text,'createdAt',created_at,'type',type,'label',label) order by created_at desc,type,id) from paged),'[]'::jsonb),
    'total',(select count(*) from filtered),'page',p_page,'pageSize',p_page_size) into result;
  return result;
end $$;
revoke all on function public.admin_analytics(integer,integer), public.admin_activity(integer,integer,integer,text) from public,anon,authenticated;
grant execute on function public.admin_analytics(integer,integer), public.admin_activity(integer,integer,integer,text) to authenticated;
commit;
