-- New enum values must commit before later migrations use them.
ALTER TYPE "BookingServiceKind" ADD VALUE 'stay';
ALTER TYPE "BookingServiceKind" ADD VALUE 'lesson';
ALTER TYPE "BookingServiceKind" ADD VALUE 'quote';
ALTER TYPE "PriceBasis" ADD VALUE 'per_night';
ALTER TYPE "PriceBasis" ADD VALUE 'package';
ALTER TYPE "PriceBasis" ADD VALUE 'quoted';
ALTER TYPE "ResourceKind" ADD VALUE 'room';
