-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('requested', 'sent', 'accepted', 'declined', 'expired');

-- CreateEnum
CREATE TYPE "AccessPurpose" AS ENUM ('sign_in', 'guest_access');

-- CreateEnum
CREATE TYPE "CustomerRequestKind" AS ENUM ('change', 'cancel', 'refund_review');

-- CreateEnum
CREATE TYPE "CustomerRequestStatus" AS ENUM ('received', 'refused');

-- AlterTable
ALTER TABLE "AvailabilityWindow" ADD COLUMN     "priceXof" INTEGER;

-- AlterTable
ALTER TABLE "BookingHold" ADD COLUMN     "accountId" UUID,
ADD COLUMN     "contactHash" CHAR(64),
ADD COLUMN     "details" JSONB,
ADD COLUMN     "multi" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "quoteRevisionId" UUID;

-- AlterTable
ALTER TABLE "BookingVariant" ADD COLUMN     "maxGuests" INTEGER,
ADD COLUMN     "sessions" INTEGER,
ADD COLUMN     "validityDays" INTEGER;

-- CreateTable
CREATE TABLE "BookingClaim" (
    "id" UUID NOT NULL,
    "holdId" UUID NOT NULL,
    "windowId" UUID NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "occupiedUntil" TIMESTAMPTZ(3) NOT NULL,
    "units" INTEGER NOT NULL,
    "priceXof" INTEGER NOT NULL,

    CONSTRAINT "BookingClaim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerAccount" (
    "id" UUID NOT NULL,
    "emailHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomerAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccountSession" (
    "id" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "accountId" UUID NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccountSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccessToken" (
    "id" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "purpose" "AccessPurpose" NOT NULL,
    "emailHash" CHAR(64) NOT NULL,
    "holdId" UUID,
    "quoteId" UUID,
    "next" TEXT,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AccessToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuestGrant" (
    "id" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "emailHash" CHAR(64) NOT NULL,
    "holdId" UUID,
    "quoteId" UUID,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GuestGrant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quote" (
    "id" UUID NOT NULL,
    "reference" TEXT NOT NULL,
    "guestId" UUID NOT NULL,
    "accountId" UUID,
    "contactHash" CHAR(64) NOT NULL,
    "service" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "request" JSONB NOT NULL,
    "status" "QuoteStatus" NOT NULL DEFAULT 'requested',
    "currentRevision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Quote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteRevision" (
    "id" UUID NOT NULL,
    "quoteId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "totalXof" INTEGER NOT NULL,
    "validUntil" TIMESTAMPTZ(3) NOT NULL,
    "lines" JSONB NOT NULL,
    "items" JSONB NOT NULL,
    "note" TEXT,
    "sentAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "QuoteRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LessonEntitlement" (
    "id" UUID NOT NULL,
    "sourceHoldId" UUID NOT NULL,
    "guestId" UUID NOT NULL,
    "accountId" UUID,
    "discipline" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "validUntil" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "LessonEntitlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditUse" (
    "id" UUID NOT NULL,
    "entitlementId" UUID NOT NULL,
    "holdId" UUID,
    "claimId" UUID,
    "requestKey" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CreditUse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerRequest" (
    "id" UUID NOT NULL,
    "holdId" UUID NOT NULL,
    "kind" "CustomerRequestKind" NOT NULL,
    "status" "CustomerRequestStatus" NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CustomerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreviewOutbox" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PreviewOutbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlertSubscription" (
    "id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "emailHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlertSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookingClaim_windowId_startsAt_occupiedUntil_idx" ON "BookingClaim"("windowId", "startsAt", "occupiedUntil");

-- CreateIndex
CREATE UNIQUE INDEX "BookingClaim_holdId_windowId_startsAt_key" ON "BookingClaim"("holdId", "windowId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerAccount_emailHash_key" ON "CustomerAccount"("emailHash");

-- CreateIndex
CREATE UNIQUE INDEX "AccountSession_tokenHash_key" ON "AccountSession"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "AccessToken_tokenHash_key" ON "AccessToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "GuestGrant_tokenHash_key" ON "GuestGrant"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Quote_reference_key" ON "Quote"("reference");

-- CreateIndex
CREATE INDEX "Quote_contactHash_idx" ON "Quote"("contactHash");

-- CreateIndex
CREATE UNIQUE INDEX "QuoteRevision_quoteId_number_key" ON "QuoteRevision"("quoteId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "LessonEntitlement_sourceHoldId_key" ON "LessonEntitlement"("sourceHoldId");

-- CreateIndex
CREATE UNIQUE INDEX "CreditUse_holdId_key" ON "CreditUse"("holdId");

-- CreateIndex
CREATE UNIQUE INDEX "CreditUse_claimId_key" ON "CreditUse"("claimId");

-- CreateIndex
CREATE UNIQUE INDEX "CreditUse_reference_key" ON "CreditUse"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "CreditUse_entitlementId_requestKey_key" ON "CreditUse"("entitlementId", "requestKey");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerRequest_holdId_kind_key" ON "CustomerRequest"("holdId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "AlertSubscription_kind_emailHash_key" ON "AlertSubscription"("kind", "emailHash");

-- CreateIndex
CREATE INDEX "BookingHold_accountId_idx" ON "BookingHold"("accountId");

-- CreateIndex
CREATE INDEX "BookingHold_contactHash_idx" ON "BookingHold"("contactHash");

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CustomerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingHold" ADD CONSTRAINT "BookingHold_quoteRevisionId_fkey" FOREIGN KEY ("quoteRevisionId") REFERENCES "QuoteRevision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingClaim" ADD CONSTRAINT "BookingClaim_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "BookingHold"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingClaim" ADD CONSTRAINT "BookingClaim_windowId_fkey" FOREIGN KEY ("windowId") REFERENCES "AvailabilityWindow"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccountSession" ADD CONSTRAINT "AccountSession_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CustomerAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "BookingGuest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CustomerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuoteRevision" ADD CONSTRAINT "QuoteRevision_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonEntitlement" ADD CONSTRAINT "LessonEntitlement_sourceHoldId_fkey" FOREIGN KEY ("sourceHoldId") REFERENCES "BookingHold"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonEntitlement" ADD CONSTRAINT "LessonEntitlement_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "BookingGuest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LessonEntitlement" ADD CONSTRAINT "LessonEntitlement_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CustomerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditUse" ADD CONSTRAINT "CreditUse_entitlementId_fkey" FOREIGN KEY ("entitlementId") REFERENCES "LessonEntitlement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditUse" ADD CONSTRAINT "CreditUse_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "BookingHold"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditUse" ADD CONSTRAINT "CreditUse_claimId_fkey" FOREIGN KEY ("claimId") REFERENCES "BookingClaim"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerRequest" ADD CONSTRAINT "CustomerRequest_holdId_fkey" FOREIGN KEY ("holdId") REFERENCES "BookingHold"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Expanded preview configurations. Existing restaurant and salon rules are unchanged.
ALTER TABLE "BookingVariant" DROP CONSTRAINT "variant_valid_configuration";
ALTER TABLE "BookingVariant" ADD CONSTRAINT "variant_valid_configuration"
  CHECK ("priceXof" > 0 AND "bufferMinutes" >= 0 AND (
    ("resourceKind" = 'covers' AND "priceBasis" = 'per_cover' AND "durationMinutes" IS NULL AND "bufferMinutes" = 0)
    OR ("resourceKind" = 'staff' AND "priceBasis" = 'fixed' AND "durationMinutes" IS NOT NULL AND "durationMinutes" > 0)
    OR ("resourceKind" = 'room' AND "priceBasis" = 'per_night' AND "durationMinutes" IS NULL
        AND "maxGuests" IS NOT NULL AND "maxGuests" > 0)
    OR ("resourceKind" = 'staff' AND "priceBasis" = 'package' AND "durationMinutes" > 0
        AND "sessions" > 0 AND "validityDays" > 0)
    OR ("priceBasis" = 'quoted' AND "durationMinutes" IS NULL)
  ));
ALTER TABLE "AvailabilityWindow" ADD CONSTRAINT "window_valid_rate" CHECK ("priceXof" IS NULL OR "priceXof" > 0);
ALTER TABLE "BookingClaim" ADD CONSTRAINT "claim_valid_interval"
  CHECK ("startsAt" < "occupiedUntil" AND "units" > 0 AND "priceXof" >= 0);

-- A lesson booked with a package credit carries no new payment. It is confirmed at creation.
ALTER TABLE "BookingHold" DROP CONSTRAINT "hold_valid_snapshot";
ALTER TABLE "BookingHold" ADD CONSTRAINT "hold_valid_snapshot"
  CHECK ("requestedAt" < "expiresAt" AND "expiresAt" <= "startsAt"
    AND "startsAt" < "serviceEndsAt" AND "serviceEndsAt" <= "occupiedUntil"
    AND "units" > 0 AND "balanceXof" >= 0
    AND "depositXof"::bigint + "balanceXof" = "totalXof" AND "currency" = 'XOF'
    AND "depositPercent" BETWEEN 1 AND 100 AND "rounding" = 'half-up' AND "holdMinutes" > 0
    AND (("totalXof" > 0 AND "depositXof" > 0)
      OR ("totalXof" = 0 AND "state" = 'confirmed' AND NOT "multi" AND "details" ->> 'format' = 'credit')));

-- The price snapshot stays immutable. The account link is one-time. The contact
-- fingerprint can change only before any payment attempt exists.
CREATE OR REPLACE FUNCTION enforce_hold_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'state' - 'accountId' - 'contactHash')
     IS DISTINCT FROM (to_jsonb(OLD) - 'state' - 'accountId' - 'contactHash') THEN
    RAISE EXCEPTION 'Booking hold snapshot is immutable';
  END IF;
  IF OLD."accountId" IS NOT NULL AND NEW."accountId" IS DISTINCT FROM OLD."accountId" THEN
    RAISE EXCEPTION 'Booking account link is permanent';
  END IF;
  IF OLD."contactHash" IS NOT NULL AND NEW."contactHash" IS DISTINCT FROM OLD."contactHash"
     AND EXISTS (SELECT 1 FROM "PaymentAttempt" WHERE "holdId" = NEW."id") THEN
    RAISE EXCEPTION 'Booking contact is fixed once payment starts';
  END IF;
  RETURN NEW;
END;
$$;
