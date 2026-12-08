# Seed data

The design's demo data, for development: four countries with made-up office holders and promises,
so the site looks like the design from the first run. Load it with one command.

```bash
pnpm services
pnpm migrate
pnpm seed
```

`pnpm seed ke` loads one country. The seed refuses to run when `NODE_ENV` is `production`, and
when `DATABASE_URL` points at another machine, unless you add `--remote`.

## The people and promises are made up

Everything the site says about someone, their name, party, promises and ratings, comes from the
design (`CodeForAfrica/promisetracker_redesign`, `src/content`). None of it describes a real person
or a real pledge. The places and offices are real, so a search for Nairobi or Kibra works as it
will with real data. Real data replaces it once editors start entering their own.

## What is in it

| Country             | Places                                                                                      | Office holders                                                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kenya, `ke`         | The country, its 47 counties with French and Swahili names, and Nairobi's 17 constituencies | President Daniel Ochieng; Nairobi's governor Achieng' Wekesa, her predecessor Mutiso Kilonzo, senator Boniface Kimathi and Kibra's MP Njeri Mwathi; three other governors |
| Sénégal, `sn`       | The country, its 14 regions and Dakar                                                       | Aïssata Diallo, mayor of Dakar                                                                                                                                            |
| Nigeria, `ng`       | The country, Kano State and Kano Central                                                    | Abdullahi Musa, governor of Kano State, and Hauwa Bello, senator for Kano Central                                                                                         |
| Côte d'Ivoire, `ci` | The country and Abidjan                                                                     | Yao Konan, mayor of Abidjan                                                                                                                                               |

There are the design's 15 promises: 10 in Kenya, 3 in Sénégal and one each in Nigeria and Côte
d'Ivoire, on 10 shared topics in `seed/data/topics.csv`. Each has its rating history as **claim
updates**. A change of rating needs evidence, so every change cites a document, dataset or post.
The Kibra housing promise has the design's full history, a correction among it, and its three
sources. Each country's `country.json` holds the text on its page.

The links in promises and evidence open the real sites the design names, such as sourceAFRICA,
open.AFRICA and the Wayback Machine, not documents about these promises.

The design gives each person a few promises, so the seed sets the site's threshold for
percentages to 5, where it is still the default of 20. Below it the site shows counts.

### Editorial content

`seed/data/editorial.json` holds the design's other content:

- the "Water and sanitation" theme across all four countries, the homepage's In focus;
- two analysis articles, on the Kibra housing money and on the first hundred days;
- the methodology page, "How a rating is decided", with its "In short" list;
- the homepage picks: the Kibra housing promise and Nairobi County, and each country's picks;
- the partners: PesaCheck, The Star, Piga Firimbi, DW Akademie, Meedan and AWS, with the
  redesign's logos in `seed/data/partners`. The Star and Piga Firimbi show for Kenya only.
- the footer's "about" text, in English and French, and a Methodology link in the header.

Anything an editor already set is kept: a partner keeps its address and countries and gets a logo
only when it has none, and the footer, links and picks are filled only where they are empty.

### Photos

`seed/photos.ts` gives the design's sample photographs from Unsplash to the people, countries,
promises, articles, theme and methodology page. `seed/data/photos.csv` lists each file in
`seed/data/photos` with the design's credit and the address it came from. Files are 1600 by 1000
pixels, since the official and claim pages show them across the page. A record that already has
an image keeps it. A row whose record is missing fails the run, so a renamed record does not lose
its photo unnoticed.

## How it works

Each country is a folder in `seed/data`, holding one spreadsheet per record type:
`offices.csv`, `areas.csv`, `actors.csv`, `terms.csv`, `claims.csv` and `claim-updates.csv`. They
are in the format editors import (`docs/admin-guide.md`, section 7), and `pnpm seed` loads them
through the same import, so they are checked the way an editor's file is.

- **It is safe to run again.** Each row matches the record it made before, by slug, or for a term
  by its actor, office, area and start date, or for a claim update by its claim and date. A second
  run changes nothing. A changed row updates its record.
- **It adds, and never removes.** A country that already exists keeps its settings. If it is not
  ready, the seed says so, since its pages will not show. Actors the seed creates are saved ready,
  in the same step, so an interrupted run never leaves one on hold. An actor that exists keeps its
  status, so one you held stays held. Records you added by hand are left alone, and so are records
  an older seed made: to start again, empty the database. Locally that is `pnpm services:down`,
  removing the Postgres volume, then `pnpm services` and `pnpm migrate`.
- **It loads in order:** the shared topics first, then for each country offices, areas, actors,
  terms, claims and claim updates, because each names records loaded before it. Then
  `seed/data/editorial.json`, which names claims in every country, and last the photos.

`seed/seed.ts` holds the loader. `tests/unit/seed.unit.spec.ts` checks every row without a
database, and `tests/int/seed.int.spec.ts` loads it all into the test database.

## Adding seed data with a feature

A feature that adds a record type, or a field the site shows, adds seed data in the same pull
request, so the next person sees it working without entering anything.

1. Add a spreadsheet, or columns, to each country in `seed/data` the feature applies to. While the
   seed is the design's demo data, follow the design's content, and keep it plainly made up.
2. If it is a new record type, add it to `SEED_ORDER` in `seed/seed.ts`, after the records it
   names, and make sure the import can read it.
3. Extend `tests/int/seed.int.spec.ts` to check that the new data reaches the site.
4. Update the table above.

To add a country, add its folder in `seed/data` with all its spreadsheets and a `country.json`,
and add its code to `SEED_COUNTRIES` in `seed/seed.ts`.
