import { defineStorage } from '@aws-amplify/backend';

export const storage = defineStorage({
  name: 'teahTvVault',
  access: (allow) => ({
    'movies/*': [allow.authenticated.to(['read', 'write', 'delete'])],
    'posters/*': [allow.authenticated.to(['read', 'write', 'delete'])],
  }),
});
