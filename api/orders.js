import { createClient } from '@supabase/supabase-js';
import {normalizeOrder} from './order-input.js';
import {notifyNewOrder,notifyCustomerOrder} from './microsoft-order-mail.js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'Method not allowed' });
  }

  let payload;
  try { payload=normalizeOrder(request.body ?? {}); } catch {
    return response.status(400).json({ error: 'Перевірте дані замовлення й кількість товарів.' });
  }
  const { data: orderId, error } = await supabase.rpc('create_store_order_v2', {p_payload:payload});

  if (error) {
    if (/Price changed/i.test(error.message||'')) return response.status(409).json({error:'Ціна товару змінилася. Оновіть сторінку й перевірте суму.'});
    const unavailable = /unavailable/i.test(error.message || '');
    if (unavailable) {
      const id = Number(error.message.match(/Product (\d+) is unavailable/i)?.[1]);
      const item = payload.items.find(row => row.productId === id);
      return response.status(409).json({
        code: 'STOCK_CHANGED', productId: item?.productId,
        error: 'Наявність змінилася. Зменште кількість або видаліть недоступний товар.'
      });
    }
    return response.status(500).json({ error: 'Не вдалося створити замовлення. Спробуйте ще раз.' });
  }
  // An email outage must never turn a saved order into an error and cause duplicates.
  let notification;
  try {notification=await notifyNewOrder(supabase,orderId);}
  catch {notification={status:'failed'};console.warn('Order email failed',{orderId});}
  let customerNotification;
  try {customerNotification=await notifyCustomerOrder(supabase,orderId);}
  catch {customerNotification={status:'failed'};console.warn('Customer order email failed',{orderId});}
  return response.status(201).json({ orderId,notification:notification.status,customerNotification:customerNotification.status });
}

