# Inventory explorer

Take-home assignment for SpendOptix.ai by Yashraj Yadav. A planner sets filters, sees matching Indian OTT, CTV, app and web inventory, and can check how every number was made.

## Run it

```
npm start
```

Open http://localhost:3000. Needs Node 18 or newer. There is nothing to install.

You can also open `public/index.html` directly: the whole app is that one file.

## Deploy it

- **Vercel:** import this repo and keep the defaults. `vercel.json` sets the build and output folder.
- **Netlify:** import the repo, or drag the `public` folder onto Netlify Drop.

## Change the data

| To change | Edit |
|---|---|
| Names, prices, users | `data/input.csv` |
| Judgement calls per property (languages, tilts, floor discount) | `data/enrichment.mjs` |
| Benchmarks, state and language splits, sources | `data/reference.mjs` |
| The estimation rules | `scripts/model.mjs` |
| Filter and reach logic, brief reader | `src/engine.js` |
| The interface | `src/page.html`, `src/app.js` |

Then run `npm test` and `npm run build`. Every CSV row needs an entry in `data/enrichment.mjs`; the build stops and names the row if one is missing.

## Assumptions made where the brief was open

- **Merged properties.** JioHotstar, ZEE5, JioTV+ and Aaj Tak each had two rows. They show once, but each row keeps its own price and audience. Filters must match on one row.
- **Audience filters.** Gender, age and income keep a property when the group's share is at least 80% of the average Indian internet user's. "Include weak matches" turns that off.
- **"Premium video".** Read as Media type: Video plus Quality: Premium. Quality is an added filter.
- **"Under ₹250 CPM".** Read as the quoted CPM. Floor CPM has its own filter.
- **Language** chooses properties. It does not cut reach.
- **Price outliers** stay in the results with a flag. The average CPM is shown with and without them.

## Known limits

- State, language, OTT age and all income splits rest on assumptions. They are marked Low or explained in the detail panel.
- App and TV audience overlap (60%) is assumed.
- Similarweb counts can miss in-app browsers, so website gender is Medium confidence.

The full method and sources are in the app under "Data notes".

## AI use

Built with Claude: research, data model, code, tests and copy. The brief reader inside the app uses plain rules, not an AI call.
