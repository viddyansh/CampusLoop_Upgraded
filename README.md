# CampusLoop

CampusLoop is a React, TypeScript, and Vite demonstration of a UPES Dehradun peer-to-peer rental marketplace. Authentication, listings, bookings, transactions, and messages currently use the app's local demonstration stores.

## Supabase setup

The Supabase SDK client and database types are scaffolded, but the existing UI and Zustand stores are **not connected to Supabase yet**. With no Supabase environment variables configured, the app continues to run using its local demonstration data.

1. Create a Supabase project.
2. In the Supabase SQL Editor, paste and run the complete contents of [`supabase/migrations/20261130212200_campusloop_initial_schema.sql`](./supabase/migrations/20261130212200_campusloop_initial_schema.sql).
3. Copy `.env.example` to `.env.local` and set:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

4. Restart the Vite development server after changing environment values.

The client is available from `src/lib/supabase.ts`; its schema types are in `src/types/database.types.ts`. It exports `null` when both variables are absent and throws a configuration error if only one is set. Never put a Supabase **secret/service-role key** in a `VITE_` variable or browser code. `.env.local` is ignored by Git; commit neither it nor real credentials.

### Schema and security notes

- Authenticated user emails are restricted to `@stu.upes.ac.in`. The database creates a pending student profile when a Supabase Auth user is created.
- The database does not treat an email-domain match as proof of enrollment. Student verification and the initial admin role must be granted by an authorized operator.
- Listings are pending moderation by default. Approve listings through a trusted administrative process before they appear in marketplace queries.
- Row-level security is enabled for application tables. Booking status changes, simulated payment records, refunds, and lender settlements are intentionally not writable by ordinary browser clients; implement those operations in trusted RPCs or Supabase Edge Functions before switching the app away from demo state.
- The schema stores refundable deposits separately from rental revenue and snapshots the commission (default 5%, allowed range 3–5%). Deposits are excluded from commission.
- OTP columns are for hashes only. Generate, hash, and verify OTPs in trusted server-side code; do not store plaintext OTPs. Do not collect card details or UPI PINs.
- Product and avatar images use the `listing-images` and `profile-avatars` Storage buckets. The migration limits uploads to supported image MIME types and user-owned folders.

To grant admin access, first create the designated Auth user, verify their UPES enrollment through your trusted process, then run an operator-controlled profile update in the SQL Editor. An example statement is included at the end of the migration. Do not expose the SQL Editor or service-role credentials to users.

## Local development

Install dependencies with `npm install`, start the app with `npm run dev`, and use `npm run build` and `npm run lint` to validate changes.
