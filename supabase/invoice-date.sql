-- Lets an admin set the date printed on an order's invoice.
-- NULL means the invoice uses the order's created_at date.
-- Safe to run more than once.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS invoice_date DATE;
