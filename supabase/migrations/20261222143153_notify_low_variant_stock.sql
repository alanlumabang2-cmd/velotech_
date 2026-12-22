-- Record new low size/color stock events without changing inventory.
-- Existing admin-only notification RLS remains unchanged.
CREATE FUNCTION private.notify_low_variant_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v record;
  v_qty numeric;
  v_old_qty numeric;
  v_old_threshold numeric;
  v_threshold numeric := COALESCE(NEW.restock_level, 5);
  v_details text[] := ARRAY[]::text[];
BEGIN
  IF NEW.status IS DISTINCT FROM 'Active'
     OR jsonb_typeof(NEW.variant_stock) IS DISTINCT FROM 'object'
     OR NOT COALESCE((SELECT s.low_stock_notifications FROM public.admin_settings s WHERE s.id = 1), true) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_old_threshold := COALESCE(OLD.restock_level, 5);
  END IF;

  FOR v IN SELECT key, value FROM jsonb_each(NEW.variant_stock) ORDER BY key LOOP
    IF jsonb_typeof(v.value) IS DISTINCT FROM 'number' THEN CONTINUE; END IF;
    v_qty := (v.value #>> '{}')::numeric;
    IF v_qty < 0 OR v_qty > v_threshold THEN CONTINUE; END IF;

    v_old_qty := NULL;
    IF TG_OP = 'UPDATE' AND OLD.status = 'Active' THEN
      IF jsonb_typeof(OLD.variant_stock -> v.key) = 'number' THEN
        v_old_qty := (OLD.variant_stock ->> v.key)::numeric;
      END IF;
    END IF;

    -- Notify when a size/color first becomes low, or when it reaches zero.
    -- Subsequent updates while the variant stays low do not repeat alerts.
    IF v_old_qty IS NULL OR v_old_qty > v_old_threshold OR (v_qty = 0 AND v_old_qty > 0) THEN
      v_details := array_append(v_details, format('%s: %s left', replace(v.key, '::', ' / '), v_qty));
    END IF;
  END LOOP;

  IF cardinality(v_details) > 0 THEN
    INSERT INTO public.admin_notifications(type, title, message)
    VALUES ('variant_low_stock', 'Low size/color stock',
      format('%s (%s) — %s. Restock threshold: %s per variant.',
        NEW.name, NEW.sku, array_to_string(v_details, '; '), v_threshold));
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.notify_low_variant_stock() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER notify_low_variant_stock
AFTER INSERT OR UPDATE OF variant_stock, restock_level, status ON public.products
FOR EACH ROW
EXECUTE FUNCTION private.notify_low_variant_stock();
