const ALATPAY_CONFIG = {
  publicKey: "REPLACE_WITH_ALATPAY_PUBLIC_KEY",
  businessId: "REPLACE_WITH_ALATPAY_BUSINESS_ID",
  currency: "NGN",
  monthlyPlanAmount: 3000,
  // Optional: wire to your backend webhook verifier before granting Pro in production
  verifyEndpoint: ""
};

// State inflation + local PMS/haulage pressure (illustrative model for demo)
const STATE_INDEX = {
  Abia:   { inflation: 1.00, fuel: 1.00 },
  Lagos:  { inflation: 1.08, fuel: 1.03 },
  Sokoto: { inflation: 1.14, fuel: 1.12 },
  Kano:   { inflation: 1.06, fuel: 1.08 },
  Enugu:  { inflation: 1.02, fuel: 1.01 },
  Abuja:  { inflation: 1.07, fuel: 1.06 }
};

// Haulage surcharge when origin != buyer state
const ORIGIN_HAULAGE = {
  Local:  1.00,
  Sokoto: 1.24,
  Kano:   1.18,
  Lagos:  1.12
};
