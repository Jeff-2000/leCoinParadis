export const paymentMethods = ['card', 'wave', 'orange_money'] as const;
export type PaymentMethod = typeof paymentMethods[number];

export type PaymentRequest = Readonly<{
  attemptId: string;
  amountXof: number;
  currency: 'XOF';
  method: PaymentMethod;
}>;

// Settlement is provider evidence only. Booking confirmation belongs to P4.
export type ProviderStatus = 'pending' | 'declined' | 'settled' | 'expired';
export type PaymentEvidence = Omit<PaymentRequest, 'currency'> & Readonly<{
  currency: string;
  transactionId: string;
  status: ProviderStatus;
}>;

export interface PaymentProvider {
  create(request: PaymentRequest): Promise<PaymentEvidence>;
  verify(transactionId: string): Promise<PaymentEvidence>;
}
