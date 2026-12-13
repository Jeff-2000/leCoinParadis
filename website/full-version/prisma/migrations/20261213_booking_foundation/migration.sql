-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "BookingServiceKind" AS ENUM ('restaurant', 'beauty');

-- CreateEnum
CREATE TYPE "ResourceKind" AS ENUM ('covers', 'staff');

-- CreateEnum
CREATE TYPE "PriceBasis" AS ENUM ('per_cover', 'fixed');

-- CreateEnum
CREATE TYPE "HoldState" AS ENUM ('held', 'retryable', 'released', 'expired', 'confirmed');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('card', 'wave', 'orange_money');

-- CreateEnum
CREATE TYPE "PaymentState" AS ENUM ('pending', 'declined', 'expired', 'settled');

-- CreateEnum
CREATE TYPE "PaymentEventKind" AS ENUM ('opened', 'declined', 'expired', 'confirmed', 'verification_unavailable', 'evidence_mismatch', 'late_settlement', 'duplicate_settlement', 'capacity_conflict');

-- CreateTable
CREATE TABLE "BookingGuest" (
    "id" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BookingGuest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingService" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "kind" "BookingServiceKind" NOT NULL,

    CONSTRAINT "BookingService_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingVariant" (
    "id" UUID NOT NULL,
    "serviceId" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "resourceKind" "ResourceKind" NOT NULL,
    "priceBasis" "PriceBasis" NOT NULL,
    "priceXof" INTEGER NOT NULL,
    "durationMinutes" INTEGER,
    "bufferMinutes" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BookingVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingResource" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "kind" "ResourceKind" NOT NULL,
    "capacity" INTEGER NOT NULL,

    CONSTRAINT "BookingResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AvailabilityWindow" (
    "id" UUID NOT NULL,
    "resourceId" UUID NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AvailabilityWindow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BookingHold" (
    "id" UUID NOT NULL,
    "guestId" UUID NOT NULL,
    "windowId" UUID NOT NULL,
    "variantId" UUID NOT NULL,
    "requestKey" TEXT NOT NULL,
    "state" "HoldState" NOT NULL DEFAULT 'held',
    "requestedAt" TIMESTAMPTZ(3) NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "serviceEndsAt" TIMESTAMPTZ(3) NOT NULL,
    "occupiedUntil" TIMESTAMPTZ(3) NOT NULL,
    "units" INTEGER NOT NULL,
    "totalXof" INTEGER NOT NULL,
    "depositXof" INTEGER NOT NULL,
    "balanceXof" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "depositPercent" INTEGER NOT NULL,
    "rounding" TEXT NOT NULL,
    "holdMinutes" INTEGER NOT NULL,
    "policyVersion" TEXT NOT NULL,

    CONSTRAINT "BookingHold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" UUID NOT NULL,
    "holdId" UUID NOT NULL,
    "paymentAttemptId" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "confirmedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Booking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentAttempt" (
    "id" UUID NOT NULL,
    "holdId" UUID NOT NULL,
    "requestKey" TEXT NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "state" "PaymentState" NOT NULL DEFAULT 'pending',
    "providerReference" TEXT NOT NULL,
    "expectedXof" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PaymentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SimulatedPayment" (
    "attemptId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "amountXof" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "status" "PaymentState" NOT NULL DEFAULT 'pending',

    CONSTRAINT "SimulatedPayment_pkey" PRIMARY KEY ("attemptId")
);

-- CreateTable
CREATE TABLE "PaymentEvent" (
    "id" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "kind" "PaymentEventKind" NOT NULL,
    "observedAt" TIMESTAMPTZ(3) NOT NULL,
    "evidence" JSONB,

    CONSTRAINT "PaymentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BookingGuest_tokenHash_key" ON "BookingGuest"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "BookingService_key_key" ON "BookingService"("key");

-- CreateIndex
CREATE UNIQUE INDEX "BookingVariant_key_key" ON "BookingVariant"("key");

-- CreateIndex
CREATE UNIQUE INDEX "BookingResource_key_key" ON "BookingResource"("key");

-- CreateIndex
CREATE UNIQUE INDEX "AvailabilityWindow_resourceId_startsAt_key" ON "AvailabilityWindow"("resourceId", "startsAt");

-- CreateIndex
CREATE INDEX "BookingHold_windowId_startsAt_occupiedUntil_idx" ON "BookingHold"("windowId", "startsAt", "occupiedUntil");

-- CreateIndex
CREATE UNIQUE INDEX "BookingHold_guestId_requestKey_key" ON "BookingHold"("guestId", "requestKey");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_holdId_key" ON "Booking"("holdId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_paymentAttemptId_key" ON "Booking"("paymentAttemptId");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_reference_key" ON "Booking"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_paymentAttemptId_holdId_key" ON "Booking"("paymentAttemptId", "holdId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_providerReference_key" ON "PaymentAttempt"("providerReference");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_holdId_requestKey_key" ON "PaymentAttempt"("holdId", "requestKey");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentAttempt_id_holdId_key" ON "PaymentAttempt"("id", "holdId");

-- CreateIndex
CREATE UNIQUE INDEX "SimulatedPayment_transactionId_key" ON "SimulatedPayment"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentEvent_attemptId_kind_key" ON "PaymentEvent"("attemptId", "kind");

-- AddForeignKey
ALTER TABLE "BookingVariant" ADD CONSTRAINT "BookingVariant_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "BookingService"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvailabilityWindow" ADD CONSTRAINT "AvailabilityWindow_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "BookingResource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "BookingGuest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_windowId_fkey" FOREIGN KEY ("windowId") REFERENCES "AvailabilityWindow"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "BookingVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "BookingHold"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_paymentAttemptId_holdId_fkey" FOREIGN KEY ("paymentAttemptId", "holdId") REFERENCES "PaymentAttempt"("id", "holdId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentAttempt" ADD CONSTRAINT "PaymentAttempt_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "BookingHold"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentEvent" ADD CONSTRAINT "PaymentEvent_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "PaymentAttempt"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Keep the persisted inventory and price snapshots consistent at rest.
ALTER TABLE "BookingResource" ADD CONSTRAINT "resource_positive_capacity"
  CHECK ("capacity" > 0 AND ("kind" <> 'staff' OR "capacity" = 1));
ALTER TABLE "BookingVariant" ADD CONSTRAINT "variant_valid_configuration"
  CHECK ("priceXof" > 0 AND "bufferMinutes" >= 0 AND (
    ("resourceKind" = 'covers' AND "priceBasis" = 'per_cover' AND "durationMinutes" IS NULL AND "bufferMinutes" = 0)
    OR ("resourceKind" = 'staff' AND "priceBasis" = 'fixed' AND "durationMinutes" IS NOT NULL AND "durationMinutes" > 0)
  ));
ALTER TABLE "AvailabilityWindow" ADD CONSTRAINT "window_nonempty"
  CHECK ("startsAt" < "endsAt");
ALTER TABLE "BookingHold" ADD CONSTRAINT "hold_valid_snapshot"
  CHECK ("requestedAt" < "expiresAt" AND "expiresAt" <= "startsAt"
    AND "startsAt" < "serviceEndsAt" AND "serviceEndsAt" <= "occupiedUntil"
    AND "units" > 0 AND "totalXof" > 0 AND "depositXof" > 0 AND "balanceXof" >= 0
    AND "depositXof"::bigint + "balanceXof" = "totalXof" AND "currency" = 'XOF'
    AND "depositPercent" BETWEEN 1 AND 100 AND "rounding" = 'half-up' AND "holdMinutes" > 0);
ALTER TABLE "PaymentAttempt" ADD CONSTRAINT "attempt_valid_amount"
  CHECK ("expectedXof" > 0 AND "currency" = 'XOF');

CREATE UNIQUE INDEX "PaymentAttempt_one_pending_per_hold" ON "PaymentAttempt"("holdId")
  WHERE "state" = 'pending';

CREATE FUNCTION enforce_hold_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'state') IS DISTINCT FROM (to_jsonb(OLD) - 'state') THEN
    RAISE EXCEPTION 'Booking hold snapshot is immutable';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER "BookingHold_immutable_snapshot" BEFORE UPDATE ON "BookingHold"
  FOR EACH ROW EXECUTE FUNCTION enforce_hold_snapshot();
