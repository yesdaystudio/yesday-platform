-- Pseudonymous marketing-only consent and payment attribution. No visitor record
-- exists until an explicit opt-in; production collection remains opt-in in code.
create table public.marketing_analytics_consents (
 token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
 distinct_id uuid not null unique,
 version text not null,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '180 days'
);
create table public.marketing_checkout_links (
 session_hash text primary key check(session_hash ~ '^[0-9a-f]{64}$'),
 consent_hash text not null references public.marketing_analytics_consents(token_hash) on delete cascade,
 purchase_event_id uuid not null unique,
 package_type text not null check(package_type in ('essential','signature','atelier')),
 design text not null,
 purchase_recorded boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.marketing_analytics_consents enable row level security;
alter table public.marketing_checkout_links enable row level security;
revoke all on public.marketing_analytics_consents,public.marketing_checkout_links from public,anon,authenticated;
grant all on public.marketing_analytics_consents,public.marketing_checkout_links to service_role;
create function public.claim_purchase_analytics(p_session_hash text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;begin
 update public.marketing_checkout_links l set purchase_recorded=true
 from public.marketing_analytics_consents c
 where l.session_hash=p_session_hash and not l.purchase_recorded and c.token_hash=l.consent_hash and c.expires_at>statement_timestamp() and c.version='2026-12-15'
 returning jsonb_build_object('distinct_id',c.distinct_id,'event_id',l.purchase_event_id,'package',l.package_type,'design',l.design) into result;
 return result;
end $$;
create function public.cleanup_marketing_analytics() returns void
language sql security definer set search_path='' as $$
 delete from public.marketing_analytics_consents where expires_at<=statement_timestamp()
$$;
revoke all on function public.claim_purchase_analytics(text),public.cleanup_marketing_analytics() from public,anon,authenticated;
grant execute on function public.claim_purchase_analytics(text),public.cleanup_marketing_analytics() to service_role;
notify pgrst,'reload schema';
