import { defineFunction, secret } from '@aws-amplify/backend';

export const preSignUp = defineFunction({
  name: 'pre-sign-up',
  resourceGroupName: 'auth',
  environment: {
    // Set in the Amplify console under Hosting > Secrets: emails separated by commas.
    ALLOWED_EMAILS: secret('ALLOWED_EMAILS'),
  },
});
