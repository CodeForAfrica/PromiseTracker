# Seed data

Real countries, with their places, offices and office holders, for development. Load them with
one command and the site has pages to work on from the first run.

```bash
pnpm services
pnpm migrate
pnpm seed
```

`pnpm seed ke` loads one country. The seed refuses to run when `NODE_ENV` is `production`, and
when `DATABASE_URL` points at another machine, unless you add `--remote`.

## What is in it

| Country       | Places                                                                                                                   | Offices                                                                                               | Office holders                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kenya, `ke`   | The country and its 47 counties, with their official codes and French and Swahili names, and Nairobi's 17 constituencies | President, Deputy President, Governor, Senator, Woman Representative, Member of the National Assembly | The President and Deputy President since 2022, and their predecessors since 2013. The governor of each county, and Nairobi's senator, woman representative and 17 MPs, elected in August 2022 |
| Senegal, `sn` | The country and its 14 regions, with French names                                                                        | President of the Republic                                                                             | President Bassirou Diomaye Faye, and Macky Sall before him                                                                                                                                    |

Both countries also have claims: Kenya's President and Nairobi's governor, and Senegal's President,
each with a title, summary, topic and deadline. They name 12 topics shared by every country, such
as Health and Affordable housing, in `seed/data/topics.csv`. The statements, the exact words, are
left empty, since the seed cannot vouch for a quote.

Each claim links its source: the news report of the pledge, or the manifesto. A claim needs a
source to be public (section 8.1 of the specification), so a claim added here needs one too. Every
link was opened and checked to report the pledge before it was added. Each is marked **verified**, with that
check as its rationale, since only verified claims are public.

Some claims also have **claim updates**, the dated entries that rate them, each with a piece of
evidence: Kenya's fertiliser subsidy at Sh3,500 in September 2022 and Sh2,500 in August 2023, the
Hustler Fund's launch on 30 November 2022 and the Social Health Insurance Act signed on 19 October
2023, and the Court of Auditors' report on Senegal's public finances, published in February 2025.
Every evidence link was opened and checked to report what its update says.

Kenya has past holders, so the site shows archived records, successors and "Past administrations".
Senegal is French first, so it shows the site in French. Actors the seed creates are marked ready,
so they appear on the site at once.

### Partners and the footer

`seed/data/editorial.json` lists the partners: Code for Africa, PesaCheck, The Star, Piga Firimbi,
DW Akademie, Meedan and AWS. The last six have the redesign's logos, in `seed/data/partners`. The
Star and Piga Firimbi are Kenyan, so they show for Kenya only; the rest show everywhere. A partner
that exists, matched by name, keeps what it has, its address and countries included, and gets a
logo only when it has none. So on a database where The Star already exists, it shows where an
editor set it to, not necessarily Kenya alone.

The same file fills the footer's "about" text, in English and French, where an editor has left it
empty. It is the redesign's text. An editor who clears it on purpose gets it back on the next
`pnpm seed`.

It also gives the header a Methodology link, "Méthodologie" in French, when the header has no
links. Links an editor set are kept.

### Photos

`seed/photos.ts` gives photos from Wikimedia Commons to 25 people (23 Kenyan, 2 Senegalese),
Kenya, Senegal and the 8 claims. Each person's is the image Wikidata lists for them (property P18), under CC0,
CC BY, CC BY-SA, a public-domain mark or an attribution-only licence. The countries use a view of
each capital, since Wikidata's image for a country is a map. `seed/data/photos.csv` lists each file in `seed/data/photos` with its credit,
and its page on Commons. A record that already has an image
keeps it. A row whose person or country is not in the seed fails the run, so a renamed
record does not lose its photo unnoticed.

Each claim has a photograph of what it is about from Commons too, such as a newly planted maize
farm in Trans Nzoia for the fertiliser pledge. A claim's row names it by its English title. Files
are stored at most 1600 pixels on their longer side, or at their size on Commons when that is
smaller, since the official and claim pages show them across the page.

Photos were checked by eye against their names. Mutula Kilonzo Jr. was left out, since his photo
looked like someone else. Everyone else shows without a photo, as do areas, topics and themes.

### Who the office holders are

The office holders are real public officials. The list was compiled without checking each row
against an official source, so check a name against the Independent Electoral and Boundaries
Commission, the county's own site or the Gazette before relying on it, and fix it here if it is
wrong. Nairobi's senator, woman representative and MPs are seeded so a search for Nairobi
shows everyone who represents it (section 7.11). Their parties are left empty until checked. The
other counties' senators, woman representatives and MPs are not seeded yet.

## How it works

Each country is a folder in `seed/data`, holding one spreadsheet per record type:
`offices.csv`, `areas.csv`, `actors.csv`, `terms.csv`, `claims.csv` and `claim-updates.csv`. They are in the format editors import
(`docs/admin-guide.md`, section 7), and `pnpm seed` loads them through the same import, so they are
checked the way an editor's file is.

- **It is safe to run again.** Each row matches the record it made before, by slug, or for a term
  by its actor, office, area and start date, or for a claim update by its claim and date. A second run changes nothing. A changed row updates
  its record.
- **It adds, and never removes.** A country that already exists keeps its settings. If it is not
  ready, the seed says so, since its pages will not show. Actors the seed creates are saved ready,
  in the same step, so an interrupted run never leaves one on hold. An actor that exists keeps its
  status, so one you held stays held. Records you added by hand are left alone. To start again, empty the database: `pnpm services:down`, remove
  the Postgres volume, then `pnpm services` and `pnpm migrate`.
- **It loads in order:** the shared topics first, then for each country offices, areas, actors,
  terms, claims and claim updates, because each names records loaded before it. Last comes
  `seed/data/editorial.json`: partners, sister tools, a theme, an article, the methodology page
  and the homepage and country picks, the partners and the footer. It loads only when every
  country is seeded, since it names claims in both. Picks and footer text an editor already set
  are kept. The photos come after it.

`seed/seed.ts` holds the loader. `tests/unit/seed.unit.spec.ts` checks every row without a
database, and `tests/int/seed.int.spec.ts` loads it all into the test database.

## Adding seed data with a feature

A feature that adds a record type, or a field the site shows, adds seed data in the same pull
request, so the next person sees it working without entering anything.

1. Add a spreadsheet, or columns, to each country in `seed/data` the feature applies to. Use real,
   public data, and say in the pull request where it came from.
2. If it is a new record type, add it to `SEED_ORDER` in `seed/seed.ts`, after the records it
   names, and make sure the import can read it.
3. Extend `tests/int/seed.int.spec.ts` to check that the new data reaches the site.
4. Update the table above.

To add a country, add its folder in `seed/data` with all its spreadsheets, and add its code to
`SEED_COUNTRIES` in `seed/seed.ts`. Its data must be that country's own and true: its real
places, offices and office holders, and claims they made, each with a source that reports it.
Never copy another country's rows or use the made-up names the tests use, such as "Kito Barasa".
A country with nothing checked yet stays out of the seed.

The tests make their own countries with made-up people, in their own databases. A local database
that shows countries other than Kenya and Senegal holds leftovers from tests or from hand edits,
and loses them only when it is emptied: the seed never deletes.
