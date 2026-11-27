import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  Movie: a
    .model({
      title: a.string().required(),
      director: a.string(),
      year: a.integer(),
      genres: a.string().array(),
      studio: a.string(),
      actors: a.string().array(),
      awards: a.string().array(),
      synopsis: a.string(),
      rating: a.string(), // e.g. PG-13
      runtimeMinutes: a.integer(),
      format: a.string(), // e.g. Blu-ray, DVD, 4K, Digital
      location: a.string(), // where the physical copy lives, e.g. "Binder 2", "TV stand 2"
      posterKey: a.string(), // S3 key under posters/
      videoKey: a.string(), // S3 key under movies/
      favorite: a.boolean(),
      lastWatchedAt: a.datetime(),
    })
    // Private vault: only signed-in family members can see or change anything.
    .authorization((allow) => [allow.authenticated()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: 'userPool' },
});
