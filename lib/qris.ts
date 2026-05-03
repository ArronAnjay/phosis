// QRIS.pw API Helper
// Documentation: https://qris.pw/api

const QRIS_API_BASE = "https://qris.pw/api";

export interface CreatePaymentParams {
  amount: number;
  orderId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  callbackUrl?: string;
}

export interface CreatePaymentResponse {
  success: boolean;
  data?: {
    transaction_id: string;
    order_id: string;
    amount: number;
    qris_url: string;
    qris_string: string;
    expires_at: string;
    created_at: string;
  };
  message?: string;
}

export interface CheckPaymentResponse {
  success: boolean;
  data?: {
    transaction_id: string;
    order_id: string;
    amount: number;
    status: "pending" | "paid" | "expired" | "failed" | "cancelled";
    paid_at?: string;
    expires_at: string;
    created_at: string;
  };
  message?: string;
}

// Create a new QRIS payment
export async function createPayment(
  params: CreatePaymentParams
): Promise<CreatePaymentResponse> {
  const apiKey = process.env.QRIS_API_KEY;
  const apiSecret = process.env.QRIS_API_SECRET;

  if (!apiKey || !apiSecret) {
    return {
      success: false,
      message: "QRIS API credentials not configured. Please set QRIS_API_KEY and QRIS_API_SECRET.",
    };
  }

  try {
    // Use NEXT_PUBLIC_API_BASE_URL for callback (supports ngrok for dev)
    const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "";
    const callbackUrl = params.callbackUrl || `${baseUrl}/api/payment/webhook`;

    const requestBody: Record<string, string | number> = {
      amount: params.amount,
      order_id: params.orderId,
      customer_name: params.customerName,
      callback_url: callbackUrl,
    };

    // Only add customer_phone if it's a valid phone number (not email)
    if (params.customerPhone && !params.customerPhone.includes("@")) {
      requestBody.customer_phone = params.customerPhone;
    }

    // Add customer_email as separate field
    if (params.customerEmail) {
      requestBody.customer_email = params.customerEmail;
    }

    console.log("[v0] QRIS Create Payment Request:", {
      url: `${QRIS_API_BASE}/create-payment.php`,
      apiKeyLength: apiKey.length,
      apiSecretLength: apiSecret.length,
      baseUrl,
      callbackUrl,
      body: requestBody,
    });

    const response = await fetch(`${QRIS_API_BASE}/create-payment.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; StreetFrame/1.0)",
        "X-API-Key": apiKey,
        "X-API-Secret": apiSecret,
      },
      body: JSON.stringify(requestBody),
    });

    console.log("[v0] QRIS API Response Status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.log("[v0] QRIS API Error Response:", errorText.substring(0, 500));
      
      if (response.status === 403) {
        return {
          success: false,
          message: "QRIS API credentials tidak valid. Pastikan QRIS_API_KEY dan QRIS_API_SECRET sudah benar.",
        };
      }
      
      return {
        success: false,
        message: `API Error (${response.status}): ${errorText.substring(0, 200)}`,
      };
    }

    const data = await response.json();
    
    if (data.success) {
      return {
        success: true,
        data: {
          transaction_id: data.transaction_id,
          order_id: data.order_id,
          amount: data.amount,
          qris_url: data.qris_url,
          qris_string: data.qris_string,
          expires_at: data.expires_at,
          created_at: data.created_at,
        },
      };
    }
    
    return {
      success: false,
      message: data.error || data.message || "Failed to create payment",
    };
  } catch (error) {
    console.error("Error creating QRIS payment:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to connect to QRIS API",
    };
  }
}

// Check payment status
export async function checkPayment(
  transactionId: string
): Promise<CheckPaymentResponse> {
  const apiKey = process.env.QRIS_API_KEY;
  const apiSecret = process.env.QRIS_API_SECRET;

  if (!apiKey || !apiSecret) {
    return {
      success: false,
      message: "QRIS API credentials not configured",
    };
  }

  try {
    const url = `${QRIS_API_BASE}/check-payment.php?transaction_id=${encodeURIComponent(transactionId)}`;
    
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; StreetFrame/1.0)",
        "X-API-Key": apiKey,
        "X-API-Secret": apiSecret,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        message: `API Error (${response.status}): ${errorText}`,
      };
    }

    const data = await response.json();
    
    if (data.success) {
      return {
        success: true,
        data: {
          transaction_id: data.transaction_id,
          order_id: data.order_id,
          amount: data.amount,
          status: data.status,
          paid_at: data.paid_at,
          expires_at: data.expires_at,
          created_at: data.created_at,
        },
      };
    }
    
    return {
      success: false,
      message: data.error || data.message || "Failed to check payment status",
    };
  } catch (error) {
    console.error("Error checking payment status:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to check payment status",
    };
  }
}

// Generate unique order ID
export function generateOrderId(): string {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `ORD-${timestamp}-${randomStr}`.toUpperCase();
}

// Format currency to IDR
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
