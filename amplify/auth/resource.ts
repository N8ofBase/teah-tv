import { defineAuth } from '@aws-amplify/backend';
import { preSignUp } from './pre-sign-up/resource';

/**
 * Email sign-in. Anyone can open the Create account tab, but the pre-sign-up
 * check only lets emails on the ALLOWED_EMAILS secret through.
 */
export const auth = defineAuth({
  loginWith: { email: true },
  triggers: { preSignUp },
});
