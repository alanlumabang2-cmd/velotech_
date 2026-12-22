-- A cancelled order has already ended its fulfillment lifecycle.
-- Keep payment status editable for verification and refunds.
CREATE FUNCTION public.prevent_cancelled_order_reopen()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF OLD.order_status = 'Cancelled' AND NEW.order_status IS DISTINCT FROM OLD.order_status THEN
    RAISE EXCEPTION USING
      ERRCODE = '23514',
      MESSAGE = 'Cancelled orders cannot change fulfillment status.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.prevent_cancelled_order_reopen() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER prevent_cancelled_order_reopen
BEFORE UPDATE OF order_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.prevent_cancelled_order_reopen();
