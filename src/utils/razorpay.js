import { paymentsApi } from '../services/apiService';

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let loader = null;

/** Loads Razorpay Checkout once. Resolves to window.Razorpay. */
export const loadRazorpay = () => {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve(window.Razorpay);
  if (loader) return loader;
  loader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay failed to load')));
    script.onerror = () => {
      loader = null; // allow a retry
      script.remove();
      reject(new Error('Could not load Razorpay. Check your internet connection and try again.'));
    };
    document.body.appendChild(script);
  });
  return loader;
};

/**
 * Pays an order that is awaiting payment, using the restaurant's own Razorpay account.
 * The server creates the Razorpay order (amount from the DB) and verifies the signature.
 * @returns {Promise<{ status: 'paid' } | { status: 'dismissed' } | { status: 'failed', message: string }>}
 */
export const payWithRazorpay = async (orderId, { name, email, phone, color } = {}) => {
  let Razorpay;
  let checkout;
  try {
    [Razorpay, checkout] = await Promise.all([loadRazorpay(), paymentsApi.createRazorpayOrder(orderId)]);
  } catch (err) {
    return { status: 'failed', message: err.message };
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = (result) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const rzp = new Razorpay({
      key: checkout.keyId,
      order_id: checkout.razorpayOrderId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: checkout.restaurantName,
      description: `Order #${checkout.orderNumber}`,
      prefill: {
        ...(name ? { name } : {}),
        ...(email ? { email } : {}),
        ...(phone ? { contact: phone } : {}),
      },
      theme: color ? { color } : undefined,
      handler: async (response) => {
        try {
          await paymentsApi.verifyRazorpay(response);
          done({ status: 'paid' });
        } catch (err) {
          done({ status: 'failed', message: err.message });
        }
      },
      modal: {
        // Closing the popup keeps the order "awaiting payment"; it can be paid later from My Orders.
        ondismiss: () => done({ status: 'dismissed' }),
      },
    });

    // A failed attempt keeps the popup open so the customer can retry; we only log it.
    rzp.on('payment.failed', (resp) => {
      console.warn('Razorpay payment failed:', resp?.error?.description || resp?.error);
    });

    rzp.open();
  });
};
