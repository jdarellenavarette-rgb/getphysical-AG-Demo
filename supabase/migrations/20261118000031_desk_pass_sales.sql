-- =============================================================================
-- GetPhysical — sell a pass or membership at the front desk
--
-- A gym taking cash at the desk had to give a free pass and then record the
-- cash separately, and the Overview counted the pass as free. Now the desk
-- sells one of the business's own products in one step: the member gets the
-- pass, and the payment is recorded with it (kind PASS, pointing at the pass),
-- in the append-only desk record.
--
-- Renewing: when the member still holds an unexpired pass for the same
-- product, the new period starts when that one ends, so paying early never
-- loses days. The pass is extended rather than duplicated.
-- =============================================================================

alter table public.desk_payments drop constraint desk_payments_kind_check;
alter table public.desk_payments
  add constraint desk_payments_kind_check check (kind in ('BOOKING', 'CLASS', 'PACK', 'EVENT', 'PASS', 'OTHER'));

create function public.sell_pass_at_desk(
  p_facility_id text,
  p_user_id uuid,
  p_product_id uuid,
  p_method text,
  p_payer_name text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.facility_products;
  v_pass public.passes;
  v_renewed boolean := false;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_method is null or p_method not in ('CASH', 'EWALLET', 'CARD', 'BANK', 'OTHER') then
    raise exception 'INVALID_METHOD' using errcode = '22023';
  end if;
  perform private.enforce_rate_limit('desk_sale', 300, interval '1 hour');

  select * into v_product
    from public.facility_products
   where id = p_product_id and facility_id = p_facility_id and is_active;
  if not found then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id and soft_deleted_at is null) then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0002';
  end if;

  -- The member has paid, so they are a member here.
  insert into public.facility_memberships (facility_id, user_id, status, source)
  values (p_facility_id, p_user_id, 'ACTIVE', 'PURCHASE')
  on conflict (facility_id, user_id) do update set status = 'ACTIVE';

  -- Renewal: extend the latest unexpired pass for this product from its end date.
  select * into v_pass
    from public.passes
   where owner_id = p_user_id and facility_id = p_facility_id
     and sku_id = v_product.id::text and status = 'ACTIVE' and valid_until > now()
   order by valid_until desc
   limit 1
   for update;
  if found then
    update public.passes
       set valid_until = v_pass.valid_until + make_interval(days => v_product.duration_days)
     where id = v_pass.id
    returning * into v_pass;
    v_renewed := true;
  else
    -- Sold, not given: no gifted_by, and the product id as its code (free passes are COMP_PASS).
    insert into public.passes (owner_id, facility_id, sku_id, pass_type, valid_until)
    values (p_user_id, p_facility_id, v_product.id::text, v_product.name,
            now() + make_interval(days => v_product.duration_days))
    returning * into v_pass;
  end if;

  insert into public.desk_payments (facility_id, amount_php, method, kind, ref_id, user_id, payer_name, note)
  values (p_facility_id, v_product.price_php, p_method, 'PASS', v_pass.id, p_user_id,
          nullif(btrim(coalesce(p_payer_name, '')), ''),
          case when v_renewed then 'Renewal: ' else '' end || v_product.name);

  return jsonb_build_object(
    'pass_id', v_pass.id,
    'valid_until', v_pass.valid_until,
    'renewed', v_renewed,
    'amount_php', v_product.price_php,
    'product_name', v_product.name
  );
end;
$$;

revoke all on function public.sell_pass_at_desk(text, uuid, uuid, text, text) from public, anon;
grant execute on function public.sell_pass_at_desk(text, uuid, uuid, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Desk totals worked out in the database: the Sales page read at most 500
-- entries, so a busy month was under-counted.
-- -----------------------------------------------------------------------------
create function public.desk_totals(p_facility_id text, p_since timestamptz)
returns table (kind text, total_php numeric)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_facility_staff(p_facility_id) then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
  select d.kind, sum(d.amount_php)
    from public.desk_payments d
   where d.facility_id = p_facility_id and d.created_at >= p_since
   group by d.kind
  having sum(d.amount_php) <> 0;
end;
$$;

revoke all on function public.desk_totals(text, timestamptz) from public, anon;
grant execute on function public.desk_totals(text, timestamptz) to authenticated;
