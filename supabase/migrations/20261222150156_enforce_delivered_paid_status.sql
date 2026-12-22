-- Marking an order Delivered confirms payment and locks its payment status.
-- Existing orders and stock are not modified by this migration.
CREATE FUNCTION public.enforce_delivered_payment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF OLD.order_status = 'Delivered'
     AND NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Delivered orders have locked payment status.';
  END IF;
  IF NEW.order_status = 'Delivered' THEN
    NEW.payment_status := 'Paid';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.sync_delivered_transaction()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.order_status = 'Delivered' AND OLD.order_status IS DISTINCT FROM 'Delivered' THEN
    UPDATE public.transactions
    SET status = 'Completed'
    WHERE order_id = NEW.id AND status IS DISTINCT FROM 'Completed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.guard_delivered_transaction_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM 'Completed'
     AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = NEW.order_id AND o.order_status = 'Delivered') THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Delivered order transactions must remain Completed.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enforce_delivered_payment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_delivered_transaction() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_delivered_transaction_status() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER enforce_delivered_payment
BEFORE UPDATE OF order_status, payment_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.enforce_delivered_payment();

CREATE TRIGGER sync_delivered_transaction
AFTER UPDATE OF order_status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_delivered_transaction();

CREATE TRIGGER guard_delivered_transaction_status
BEFORE INSERT OR UPDATE OF status, order_id ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.guard_delivered_transaction_status();
