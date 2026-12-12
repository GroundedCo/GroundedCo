import { NextRequest, NextResponse } from 'next/server'
import { getRazorpay } from '@/lib/razorpay'
import { createServerClient } from '@/lib/supabase/server'

function generateOrderRef(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no ambiguous chars (0,O,1,I)
  let ref = 'GRD-'
  for (let i = 0; i < 6; i++) ref += chars[Math.floor(Math.random() * chars.length)]
  return ref
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      amount: number
      productId: string
      quantity: number
      customer: {
        name: string
        email: string
        phone: string
        addressLine1: string
        addressLine2: string
        city: string
        state: string
        pincode: string
        notes: string
      }
    }

    const { productId, quantity, customer } = body

    if (!productId || typeof productId !== 'string') {
      return NextResponse.json({ error: 'Please choose a rug to order.' }, { status: 400 })
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return NextResponse.json({ error: 'Please choose a valid quantity.' }, { status: 400 })
    }
    if (!customer || typeof customer !== 'object') {
      return NextResponse.json({ error: 'Please fill in your delivery details.' }, { status: 400 })
    }

    // Price, name and stock come from the database, never from the browser
    const supabase = createServerClient()
    const { data: product, error: productError } = await supabase
      .from('featured_products')
      .select('id, name, price, stock_count, is_visible, is_one_of_one')
      .eq('id', productId)
      .maybeSingle()

    if (productError) {
      console.error('Checkout product lookup failed:', productError)
      return NextResponse.json({ error: 'We could not start your order. Please try again.' }, { status: 500 })
    }
    if (!product || product.is_visible !== true) {
      return NextResponse.json({ error: 'This rug is not available to order.' }, { status: 404 })
    }
    if (product.is_one_of_one === true) {
      return NextResponse.json(
        { error: 'This is a One of 1 piece. Please send us an inquiry instead of ordering online.' },
        { status: 400 }
      )
    }

    const amount = product.price * quantity * 100 // rupees to paise
    if (!Number.isSafeInteger(amount) || amount < 100) {
      return NextResponse.json({ error: 'This rug cannot be ordered online right now.' }, { status: 400 })
    }

    const stock = product.stock_count ?? 0
    if (quantity > stock) {
      return NextResponse.json(
        { error: stock > 0 ? `Only ${stock} left. Please lower the quantity.` : 'This rug is sold out.' },
        { status: 409 }
      )
    }

    // The browser's total is only compared, so nobody pays a price their page didn't show
    if (body.amount !== amount) {
      return NextResponse.json(
        { error: 'The price of this rug has changed. Please refresh the page and try again.' },
        { status: 409 }
      )
    }

    const orderRef = generateOrderRef()
    const razorpay = getRazorpay()

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: orderRef,
      notes: { productId: product.id, orderRef } as Record<string, string>,
    })

    // Save pending order to Supabase using service role
    const { error: dbError } = await supabase.from('orders').insert({
      order_ref: orderRef,
      razorpay_order_id: order.id,
      product_id: product.id,
      product_name: product.name,
      quantity,
      amount_paise: amount,
      status: 'pending',
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone,
      address_line1: customer.addressLine1,
      address_line2: customer.addressLine2,
      address_city: customer.city,
      address_state: customer.state,
      address_pincode: customer.pincode,
      notes: customer.notes,
    })

    if (dbError) {
      console.error('Supabase insert failed:', JSON.stringify(dbError))
      return NextResponse.json(
        { error: `Failed to save order: ${dbError.message} (code: ${dbError.code})` },
        { status: 500 }
      )
    }


    return NextResponse.json({ ...order, order_ref: orderRef })
  } catch (err) {
    const rzpErr = err as { error?: { description?: string } }
    const message = err instanceof Error
      ? err.message
      : rzpErr?.error?.description ?? 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
