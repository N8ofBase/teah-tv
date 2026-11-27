import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

export const client = generateClient<Schema>();
export type Movie = Schema['Movie']['type'];
export type MovieInput = Omit<Movie, 'id' | 'createdAt' | 'updatedAt'>;

/** Load every movie, following pagination. Collections of a few thousand are fine in-browser. */
export async function listAllMovies(): Promise<Movie[]> {
  const all: Movie[] = [];
  let nextToken: string | null | undefined = undefined;
  do {
    const res: { data: Movie[]; nextToken?: string | null; errors?: unknown[] } =
      await client.models.Movie.list({ limit: 1000, nextToken });
    if (res.errors?.length) throw new Error(JSON.stringify(res.errors));
    all.push(...res.data);
    nextToken = res.nextToken;
  } while (nextToken);
  return all;
}

/** Strip nulls in arrays and empty strings so DynamoDB stays tidy. */
export function cleanList(list: (string | null)[] | null | undefined): string[] {
  return (list ?? []).filter((s): s is string => !!s && s.trim().length > 0).map((s) => s.trim());
}
