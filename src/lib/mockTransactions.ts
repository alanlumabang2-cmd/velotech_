import { supabase } from './supabase';
import type { OrganizationId } from '../types';

/** Read-only synthetic transactions. Never use these as operational orders. */
export interface MockTransaction {
  id: string;
  transaction_date: string;
  organization: OrganizationId;
  customer_code: string;
  customer_label: string;
  product_label: string;
  payment_method: string;
  status: 'Completed' | 'Cancelled';
  amount: number;
  quantity: number;
  demo_area: string;
}
export async function fetchMockTransactions(): Promise<MockTransaction[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const rows: MockTransaction[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('bi_historical_transactions')
      .select('id,transaction_date,organization,customer_code,customer_label,product_label,payment_method,status,amount,quantity,demo_area')
      .order('id').range(offset, offset + 499);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as unknown as MockTransaction[];
    rows.push(...page.map(row => ({ ...row, amount: Number(row.amount), quantity: Number(row.quantity) })));
    if (page.length < 500) return rows;
  }
}
