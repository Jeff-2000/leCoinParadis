export type PaymentRequest = Readonly<{
  attemptId: string;
  amountXof: number;
  currency: 'XOF';
}>;

// Settlement is provider evidence only. Booking confirmation belongs to P4.
export type ProviderStatus = 'pending' | 'declined' | 'settled' | 'expired';
export type PaymentEvidence = PaymentRequest & Readonly<{
  transactionId: string;
  status: ProviderStatus;
}>;

export interface PaymentProvider {
  create(request: PaymentRequest): Promise<PaymentEvidence>;
  verify(transactionId: string): Promise<PaymentEvidence>;
}
