import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type LiveSession = {
  id: string;
  session_name: string;
  session_date: string;
  status: 'ongoing' | 'completed';
  created_at: string;
};

export type SalesItem = {
  id: string;
  session_id: string;
  customer_name: string;
  item_description: string;
  price: number;
  order_number: number;
  created_at: string;
};

export type CustomerSummary = {
  customer_name: string;
  total_items: number;
  total_price: number;
  items: SalesItem[];
};
