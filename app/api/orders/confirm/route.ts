import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { createServerClient } from '@/lib/supabase/server'

// Lowers stock and records the sale. The update only goes through if stock is still the
// number we just read; if another order changed it in between, read again and retry.
async function lowerStock(
  supabase: ReturnType<typeof createServerClient>,
  productId: string,
  quantity: number,
  notes: string
) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const { data: product, error: readError } = await supabase
      .from('featured_products')
      .select('stock_count')
      .eq('id', productId)
      .maybeSingle()

    if (readError || !product) {
      console.error(`Stock not lowered (${notes}): product lookup failed`, readError)
      return
    }

    const currentStock: number = product.stock_count ?? 0
    const newStock = Math.max(0, currentStock - quantity)

    if (newStock !== currentStock) {
      const { data: updated, error: updateError } = await supabase
        .from('featured_products')
        .update({ stock_count: newStock })
        .eq('id', productId)
        .eq('stock_count', currentStock)
        .select('id')

      if (updateError) {
        console.error(`Stock not lowered (${notes}):`, updateError)
        return
      }
      if (updated.length === 0) continue // another order got in first
    }

    const { error: entryError } = await supabase.from('stock_entries').insert({
      product_id: productId,
      admin_email: 'system@grounded.in',
      change_type: 'sale',
      delta: -quantity,
      new_total: newStock,
      notes,
    })
    if (entryError) console.error('Stock entry insert failed:', entryError)
    return
  }
  console.error(`Stock not lowered (${notes}): too many simultaneous changes`)
}

export async function POST(req: NextRequest) {
  try {
    const { paymentId, orderId, signature, productId, quantity } = (await req.json()) as {
      paymentId?: string
      orderId?: string
      signature?: string
      productId?: string
      quantity?: number
    }

    if (!paymentId || !orderId || !signature) {
      return NextResponse.json({ error: 'Missing payment verification fields' }, { status: 400 })
    }

    // Validate Razorpay signature server-side
    const secret = process.env.RAZORPAY_KEY_SECRET
    if (!secret) {
      console.error('RAZORPAY_KEY_SECRET not set')
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex')

    const signatureMatches =
      signature.length === expectedSignature.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature))
    if (!signatureMatches) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 })
    }

    // Mark the order paid. Only the first confirmation matches this filter, so a repeat
    // can't lower stock again or turn a refunded order back to paid. 'failed' is included
    // because an order can be marked failed in admin while the customer is still paying.
    const supabase = createServerClient()
    const { data: newlyPaid, error: dbError } = await supabase
      .from('orders')
      .update({
        status: 'paid',
        razorpay_payment_id: paymentId,
      })
      .eq('razorpay_order_id', orderId)
      .in('status', ['pending', 'failed'])
      .select('order_ref, product_id, quantity')
      .maybeSingle()

    if (dbError) {
      console.error('Failed to update order status:', dbError)
    }

    let order = newlyPaid
    if (newlyPaid?.product_id) {
      await lowerStock(supabase, newlyPaid.product_id, newlyPaid.quantity, `Auto: Order ${newlyPaid.order_ref} — Razorpay ${paymentId}`)
    } else if (!newlyPaid) {
      // Already confirmed earlier: change nothing, just return the same order details
      const { data: existing, error: lookupError } = await supabase
        .from('orders')
        .select('order_ref, product_id, quantity')
        .eq('razorpay_order_id', orderId)
        .maybeSingle()
      if (lookupError || !existing) {
        console.error(`Paid order not found for Razorpay order ${orderId}:`, lookupError)
      }
      order = existing
    }

    return NextResponse.json({
      success: true,
      order_ref: order?.order_ref ?? null,
      productId: order?.product_id ?? productId,
      quantity: order?.quantity ?? quantity,
    })
  } catch (err) {
    console.error('Payment confirmation failed:', err)
    return NextResponse.json({ error: 'We could not confirm your payment. Please contact us.' }, { status: 500 })
  }
}
