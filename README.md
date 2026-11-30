# Teah TV 🎬

A private, searchable vault for Teah's movie collection, with a little streaming service built in.

- **Search** by title, director, year, genre, studio, actor, or award (or everything at once), plus genre, decade, "watchable now" and favorites filters.
- **Click any name** on a movie (a director, actor, studio, award) to see everything else in the vault that shares it.
- **Three ways to add media** from the **+ Add** button:
  - **Type it in:** one form with every detail (type, year, director, studio, genres, actors, awards, rating, runtime, format, edition, where the disc is kept, barcode, notes, synopsis, poster, video). **Save and add another** keeps the type, format and location, so cataloging a whole binder goes fast, and it warns you if a title is already in the vault.
  - **Import a list:** choose a CSV file or paste rows straight from Excel or Google Sheets. You see a preview first, titles already in the vault are spotted, and you choose to update them, skip them, or add another copy.
  - **Upload digital files:** drop in a batch of videos at once. File names like `The.Iron.Giant.1999.1080p.mp4` become "The Iron Giant (1999)", get matched to the title already in the vault, or become a new title. Each file shows its own progress bar, and big files upload in parts.
- **Watch** any title with a digital copy in the browser. It remembers where you stopped.
- **Export to spreadsheet** (in the ⋯ menu) downloads the whole catalog as a CSV in the same shape the importer reads, as a backup or for editing in bulk.
- **🎲 Play random movie** picks something to watch. If a search or filter is active, it picks from those results, so "random comedy from the 90s" works.
- **Know where the disc is:** every movie can record where its physical copy is kept ("Binder 2", "TV stand 2"), and you can search or filter by location.
- **Private by design:** sign-in is required for everything, public sign-up is turned off, and every video lives in a private S3 bucket reached only by short-lived signed links.

Built with React + Vite on **AWS Amplify Gen 2**: Cognito (sign-in), AppSync + DynamoDB (the catalog), S3 (posters and movies).

---

## Deploy it (about 20 minutes, once)

### 1. Put the code on GitHub
Create an empty **private** repo (for example `teah-tv`) at https://github.com/new, then from this folder:

```bash
git remote add origin https://github.com/<you>/teah-tv.git
git push -u origin main
```

### 2. Create the Amplify app
1. Open the **AWS Amplify console** → **Create new app** → **GitHub** → authorize → pick the `teah-tv` repo and the `main` branch.
2. Amplify detects a Gen 2 app and uses `amplify.yml` from the repo. Keep the defaults and choose **Save and deploy**.
3. The first build takes about 5 to 10 minutes. It creates the user pool, database, and storage bucket, then publishes the site at an `https://main.xxxxx.amplifyapp.com` address.

### 3. Invite yourself (and family)
Public sign-up is off, so you add people yourself:
1. In the Amplify app, open **Authentication** (or go to **Amazon Cognito → User pools** and pick the one named `amplifyAuthUserPool…`).
2. **Create user** → enter the email → choose **Send an email invitation** (or set a temporary password).
3. They sign in at the site and choose their own password.

### 4. Connect teahtv.prismcortex.net
1. In the Amplify app: **Hosting → Custom domains → Add domain**.
2. Enter `prismcortex.net`, then **Configure domain**. Turn off the root/`www` entries and add the subdomain **`teahtv`** pointing at branch **`main`**.
3. **If prismcortex.net is in Route 53 in the same AWS account**, Amplify adds the DNS records for you. Done.
4. **If the DNS lives somewhere else** (GoDaddy, Namecheap, Cloudflare, Squarespace…), Amplify shows two CNAME records. Add both at your DNS provider:
   - the **SSL verification** CNAME (a long `_abc123.prismcortex.net` → `_xyz.acm-validations.aws` record)
   - **`teahtv`** → `xxxxxxxx.cloudfront.net`
   On Cloudflare, set both to **DNS only** (grey cloud).
5. Verification usually takes 15 to 30 minutes (up to 48 hours). Then https://teahtv.prismcortex.net is live with a free SSL certificate.

---

## Using it

- **+ Add** opens the three ways in. The import window has a sample sheet to download. In a spreadsheet, separate several genres, actors or awards in one cell with `;`. Column names are flexible (`Shelf`, `Storage` or `Location` all work, as do `Cast`/`Actors` and `UPC`/`Barcode`).
- **Digital copies:** use **Upload digital files** for a batch, or open a title → **Edit** for one. **MP4 (H.264 video, AAC audio)** plays in every browser and on phones. MKV/AVI files usually won't play in a browser; convert them first with the free [HandBrake](https://handbrake.fr) using the "Fast 1080p30" preset.

## What it costs (rough AWS prices)
- The catalog, sign-in, and hosting fit comfortably in the free tier or cost cents per month.
- **Storage:** about $0.023 per GB per month. A 2 GB 1080p movie is about 5¢/month; 200 movies ≈ $9/month.
- **Streaming:** about $0.09 per GB watched beyond the free 100 GB/month, so roughly 18¢ to watch a 2 GB movie once you're past that.

## Working on it locally
```bash
npm install
npx ampx sandbox      # needs AWS credentials; creates a personal cloud sandbox and amplify_outputs.json
npm run dev
```

## Project layout
```
amplify/            backend: auth, data (Movie model), storage, backend.ts
src/App.tsx         the vault: search, filters, grid, random play
src/components/     MovieDetail, MovieEditor (uploads), Player, ImportDialog, Poster
src/lib/            search logic, CSV import, S3 helpers, data client
amplify.yml         Amplify build settings
```

## Keep it personal 💛
Streaming here is meant for your own household's copies of movies you own. Keep the site invite-only, and don't share accounts or links outside the family.
