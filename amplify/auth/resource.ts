import { defineAuth } from '@aws-amplify/backend';

/**
 * Email sign-in. Self sign-up is switched off in backend.ts, so only people
 * you invite (from the Cognito console) can get into the vault.
 */
export const auth = defineAuth({
  loginWith: { email: true },
});
