import type { PreSignUpTriggerHandler } from 'aws-lambda';

/**
 * Only emails on the approved list can create their own account.
 * People you add yourself in the Cognito console are always allowed.
 */
export const handler: PreSignUpTriggerHandler = async (event) => {
  if (event.triggerSource !== 'PreSignUp_SignUp') return event;

  const email = (event.request.userAttributes.email ?? '').trim().toLowerCase();
  const allowed = (process.env.ALLOWED_EMAILS ?? '')
    .split(/[\s,;]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!email || !allowed.includes(email)) {
    throw new Error("This email isn't on the Teah TV guest list yet. Ask the family to add it.");
  }
  return event;
};
