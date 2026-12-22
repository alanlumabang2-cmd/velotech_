-- Cancelled cash-on-delivery orders cannot change their payment status.
-- Electronic payments stay editable so an administrator can verify or record a refund.
CREATE FUNCTION public.prevent_cancelled_cod_payment_edit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF OLD.order_status = 'Cancelled' AND NEW.payment_method IS DISTINCT FROM OLD.payment_method THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Cancelled orders cannot change payment method.';
  END IF;
  IF NEW.order_status = 'Cancelled'
     AND NEW.payment_status IS DISTINCT FROM OLD.payment_status
     AND (OLD.payment_method NOT IN ('GCash','PayMaya','Go-Tyme','GCash / E-Wallet')
          OR NEW.payment_method NOT IN ('GCash','PayMaya','Go-Tyme','GCash / E-Wallet')) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Cancelled cash-on-delivery orders have locked payment status.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.prevent_cancelled_cod_payment_edit() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER prevent_cancelled_cod_payment_edit
BEFORE UPDATE OF order_status, payment_status, payment_method ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.prevent_cancelled_cod_payment_edit();
