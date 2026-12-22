import type { Product } from '../types';

export type LowStockVariant = { key: string; size: string; color: string; quantity: number };

/** Only tracked variants are eligible. Missing variant quantities are not fabricated. */
export function getLowStockVariants(product: Pick<Product,'variantStock'|'restockLevel'>): LowStockVariant[] {
  const threshold=Number(product.restockLevel);
  if(!Number.isFinite(threshold))return [];
  return Object.entries(product.variantStock??{}).flatMap(([key,value])=>{
    const quantity=Number(value);
    if(typeof value!=='number'||!Number.isFinite(quantity)||quantity<0||quantity>threshold)return [];
    const [size,...colorParts]=key.split('::');
    return [{key,size:size||'Standard',color:colorParts.join('::')||'Default',quantity}];
  }).sort((a,b)=>a.quantity-b.quantity||a.key.localeCompare(b.key));
}
