// Midtrans Snap utilities — pure functions, no Convex imports

export function getSnapUrl(isProduction: boolean): string {
  return isProduction
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions'
}

export function buildAuthHeader(serverKey: string): string {
  return 'Basic ' + btoa(serverKey + ':')
}

export async function verifySignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
  signatureKey: string,
): Promise<boolean> {
  const payload = orderId + statusCode + grossAmount + serverKey
  const data = new TextEncoder().encode(payload)
  const hashBuffer = await crypto.subtle.digest('SHA-512', data)
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return hashHex === signatureKey
}

export function mapTransactionStatus(
  transactionStatus: string,
  fraudStatus?: string,
): 'paid' | 'pending' | 'failed' {
  switch (transactionStatus) {
    case 'capture':
      return fraudStatus === 'accept' ? 'paid' : 'failed'
    case 'settlement':
      return 'paid'
    case 'pending':
      return 'pending'
    case 'deny':
    case 'cancel':
    case 'expire':
      return 'failed'
    default:
      return 'pending'
  }
}

export function generateOrderId(bookingReference: string): string {
  const ts = Date.now().toString(36)
  return `${bookingReference}-${ts}`
}
