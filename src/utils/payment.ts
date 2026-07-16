export const initiateRazorpayPayment = async () => {
  try {
    const res = await fetch('/api/create-order', { method: 'POST' });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw new Error(payload.error || "Backend payment API error");
    }
    const order = await res.json();

    const options = {
      key: order.keyId, // public key id provided by the backend from env vars
      amount: order.amount,
      currency: order.currency,
      name: "Xevos Pro",
      description: "Lifetime Access to ATS Optimizer",
      order_id: order.id,
      handler: function () {
        // Add logic here to enable pro features in local storage or backend
        localStorage.setItem('xevos_pro_status', 'active');
        window.location.reload();
      },
      prefill: {
        name: "User",
        email: "user@example.com",
        contact: "9999999999"
      },
      theme: {
        color: "#0f172a"
      },
      config: {
        display: {
          blocks: {
            upi: {
              name: "Pay via UPI",
              instruments: [
                {
                  method: "upi"
                }
              ]
            },
            cards: {
              name: "Pay via Card",
              instruments: [
                {
                  method: "card"
                }
              ]
            }
          },
          sequence: ['block.upi', 'block.cards'],
          preferences: {
            show_default_blocks: false
          }
        }
      }
    };
    
    const rzp = new (window as any).Razorpay(options);
    rzp.on('payment.failed', function (response: any){
      alert("Payment Failed: " + response.error.description);
    });
    rzp.open();
  } catch (err) {
    console.error(err);
    alert("Unable to reach payment gateway. Our servers might be restarting, please try again in a moment.");
  }
};
