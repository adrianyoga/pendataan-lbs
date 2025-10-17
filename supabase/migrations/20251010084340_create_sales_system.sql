/*
  # TikTok Live Sales System - Initial Schema

  1. New Tables
    - `live_sessions`
      - `id` (uuid, primary key) - Unique identifier for each live session
      - `session_name` (text) - Name/description of the live session (e.g., "Live 10 Okt 2025")
      - `session_date` (date) - Date of the live session
      - `status` (text) - Status: 'ongoing' or 'completed'
      - `created_at` (timestamptz) - Timestamp when session was created
    
    - `sales_items`
      - `id` (uuid, primary key) - Unique identifier for each item sold
      - `session_id` (uuid, foreign key) - Reference to live_sessions
      - `customer_name` (text) - Name of the customer who won the item
      - `item_description` (text) - Description of the thrift item
      - `price` (numeric) - Price of the item
      - `order_number` (integer) - Order in which item was sold
      - `created_at` (timestamptz) - Timestamp when item was recorded

  2. Security
    - Enable RLS on all tables
    - Add policies for public access (since this is for internal business use)

  3. Indexes
    - Add index on session_id for faster queries
    - Add index on customer_name for grouping operations
*/

-- Create live_sessions table
CREATE TABLE IF NOT EXISTS live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_name text NOT NULL,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'ongoing',
  created_at timestamptz DEFAULT now()
);

-- Create sales_items table
CREATE TABLE IF NOT EXISTS sales_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES live_sessions(id) ON DELETE CASCADE,
  customer_name text NOT NULL,
  item_description text NOT NULL,
  price numeric NOT NULL CHECK (price >= 0),
  order_number integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_sales_items_session_id ON sales_items(session_id);
CREATE INDEX IF NOT EXISTS idx_sales_items_customer_name ON sales_items(customer_name);

-- Enable Row Level Security
ALTER TABLE live_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_items ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (internal business use)
CREATE POLICY "Anyone can view live sessions"
  ON live_sessions FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert live sessions"
  ON live_sessions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update live sessions"
  ON live_sessions FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete live sessions"
  ON live_sessions FOR DELETE
  USING (true);

CREATE POLICY "Anyone can view sales items"
  ON sales_items FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert sales items"
  ON sales_items FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update sales items"
  ON sales_items FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete sales items"
  ON sales_items FOR DELETE
  USING (true);