-- Keep fulfillment-driven payment status separate from the previously recorded wallet status.
-- The recorded value is an application record, not proof of a gateway payment.
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS recorded_wallet_payment_status text
  CHECK (recorded_wallet_payment_status IN ('Paid', 'Refunded'));
COMMENT ON COLUMN public.orders.recorded_wallet_payment_status IS
  'Previously recorded wallet payment state retained while fulfillment payment status is Pending; not gateway verification.';

CREATE OR REPLACE FUNCTION public.enforce_delivered_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  wallet boolean := NEW.payment_method IN ('GCash','PayMaya','Go-Tyme','GCash / E-Wallet');
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF wallet AND NEW.payment_status IN ('Paid','Refunded') THEN
      NEW.recorded_wallet_payment_status := NEW.payment_status;
    END IF;
  ELSE
    -- Keep existing wallet history even when the status is reset to Pending.
    NEW.recorded_wallet_payment_status := OLD.recorded_wallet_payment_status;
    IF wallet AND OLD.payment_status IN ('Paid','Refunded') THEN
      NEW.recorded_wallet_payment_status := OLD.payment_status;
    END IF;
    IF OLD.order_status = 'Delivered' AND NEW.order_status = 'Delivered'
       AND NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Delivered orders have locked payment status.';
    END IF;
    IF wallet AND NEW.order_status = 'Cancelled' AND OLD.order_status <> 'Cancelled'
       AND NEW.payment_status = 'Pending' AND NEW.recorded_wallet_payment_status IS NOT NULL THEN
      NEW.payment_status := NEW.recorded_wallet_payment_status;
    END IF;
  END IF;
  IF NEW.order_status IN ('Pending','Processing','Shipped') THEN
    NEW.payment_status := 'Pending';
  ELSIF NEW.order_status = 'Delivered' THEN
    NEW.payment_status := 'Paid';
  END IF;
  IF wallet AND NEW.order_status = 'Cancelled' AND NEW.payment_status IN ('Paid','Refunded') THEN
    NEW.recorded_wallet_payment_status := NEW.payment_status;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_delivered_payment ON public.orders;
CREATE TRIGGER enforce_delivered_payment
BEFORE INSERT OR UPDATE OF order_status, payment_status, payment_method, recorded_wallet_payment_status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.enforce_delivered_payment();

CREATE OR REPLACE FUNCTION public.sync_delivered_transaction()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_status text;
BEGIN
  IF NEW.order_status = 'Delivered' THEN v_status := 'Completed';
  ELSIF NEW.order_status IN ('Pending','Processing','Shipped') THEN v_status := 'Pending';
  END IF;
  IF v_status IS NOT NULL THEN
    UPDATE public.transactions SET status = v_status
    WHERE order_id = NEW.id AND status IS DISTINCT FROM v_status;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS sync_delivered_transaction ON public.orders;
CREATE TRIGGER sync_delivered_transaction
AFTER UPDATE OF order_status, payment_status ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.sync_delivered_transaction();

CREATE OR REPLACE FUNCTION public.guard_delivered_transaction_status()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE fulfillment text;
BEGIN
  SELECT order_status INTO fulfillment FROM public.orders WHERE id = NEW.order_id;
  IF fulfillment = 'Delivered' AND NEW.status IS DISTINCT FROM 'Completed' THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Delivered order transactions must remain Completed.';
  ELSIF fulfillment IN ('Pending','Processing','Shipped') THEN
    NEW.status := 'Pending';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enforce_delivered_payment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_delivered_transaction() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_delivered_transaction_status() FROM PUBLIC, anon, authenticated;

-- Reconcile only current in-progress orders and their linked transactions; no
-- cancelled, delivered or synthetic historical transactions are rewritten.
UPDATE public.orders SET payment_status = 'Pending'
WHERE order_status IN ('Pending','Processing','Shipped')
  AND payment_status IS DISTINCT FROM 'Pending';
UPDATE public.transactions t SET status = 'Pending'
WHERE status IS DISTINCT FROM 'Pending'
  AND EXISTS (SELECT 1 FROM public.orders o WHERE o.id = t.order_id
    AND o.order_status IN ('Pending','Processing','Shipped'));
