# Admin guide

How to set up PromiseTracker in the admin, at `/admin`. It covers what the admin can do today and
grows as features land. The [system specification](spec/promisetracker-v3-system-specification.md)
explains the rules behind each step.

## Contents

1. Signing in
2. Users and roles
3. Languages
4. Countries
5. Areas and offices
6. Actors and terms
7. Claims and topics
8. Importing from a spreadsheet
9. Area outlines
10. Documents
11. Site settings
12. Publishing: what is public, and when
13. Search
14. Submissions and the newsletter

The admin's menu groups record types by what they are for:

| Group          | Holds                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------ |
| People         | Actors, Terms                                                                                    |
| Claims         | Claims, Claim updates, Evidence, Rating reviews, Submissions, Topics, Rating scales, Claim types |
| Places         | Countries, Areas, Offices, Boundaries                                                            |
| Sources        | Documents, Source files, Extractions                                                             |
| Media library  | Images, such as actor photos                                                                     |
| Imports        | Imports, Saved mappings                                                                          |
| Administration | Users, Settings, Search index, Search log, Newsletter sign-ups                                   |
| Public site    | Site settings, Themes, Articles, Pages, Partners, Sister tools                                   |

## 1. Signing in

Sign in at `/admin` with your email address and password. Five wrong passwords lock the account
for fifteen minutes.

**Staging**, at https://promisetracker-v3.dev.codeforafrica.org/admin, runs the latest version
from `main` so editors can try each piece as it lands. It updates by itself a few minutes after
each change is merged. Its accounts are separate from production's, search engines do not index
it, and its email goes to a test mailbox rather than to anyone's inbox.

**The first super-admin** is not created in the admin. Whoever runs the server sets two
environment variables before the first start, and the account is created when no user exists:

```bash
PT_ADMIN_EMAIL=you@example.org
PT_ADMIN_PASSWORD=a-password-of-at-least-12-characters
```

Nobody can register through the admin. A super-admin adds everyone else.

**A forgotten password.** "Forgot password?" on the sign-in page sends a reset link once the server
has an email provider (`SMTP_HOST`). In development the email goes to Mailpit, at
http://localhost:8025. Without a provider, ask a super-admin to set a new password: Administration >
Users, open the user, and type a new one.

## 2. Users and roles

Administration > Users > Create New. Give the person a name, an email address, a password and one
or more roles. A person can hold several roles.

| Role        | Can                                                                                  |
| ----------- | ------------------------------------------------------------------------------------ |
| super-admin | Everything: users, countries, areas, offices, imports of places, settings            |
| editor      | Decide what is public, rate claims, edit site settings and editorial content         |
| contributor | Add actors, documents and draft claims. Can hold a record, not publish it            |
| reviewer    | Review AI candidates and set verdicts. Can set a claim's verdict, not edit the claim |
| moderator   | Handle citizen submissions                                                           |
| viewer      | Read the admin, change nothing                                                       |

Only a super-admin can give roles. The last super-admin cannot be deleted or lose the role, so the
system always has someone who can manage users.

**Countries** on a user is a list of the countries they work on. Version 1 records it but does not
limit editing by it.

## 3. Languages

The site runs in the languages the `PT_LOCALES` setting switches on, such as `en,fr`. English is
always on. Five languages are registered: English, French, Portuguese, Arabic and Swahili. Adding
another needs a developer.

**Editing in another language.** Use the language menu at the top right of the admin. Fields marked
with a language, such as "Name — Français", hold one value per language. Switch language, type the
translation and save. Fields without a language mark hold one value for every language.

A record is public in a language only when its required fields have a value in that language. A
missing translation is never filled with English on the site. The site shows a short "not available
in this language" notice with links to the languages the page has.

## 4. Countries

Only super-admins manage countries. Places > Countries > Create New.

1. **Country:** choose it from the list of African countries.
2. **Save.** The name fills in, in every language, along with the region and the languages the
   country usually publishes in.
3. **Check the languages** and the default language, and change them if needed.
4. **About:** a short description, per language. Optional.
5. **Image** and **Image Credit:** the photograph behind the country page's heading, with who took
   it. Optional; without one the heading is dark. Use a wide photograph, at least 1800 pixels
   across, since the text sits over its lower part.
6. **Record Status,** in the sidebar: leave it on **hold** while you set the country up. Set it to
   **ready** to make it public.

Once saved, the country cannot be changed, because its code is part of every address, such as
`/en/ke`. The code and region show in the sidebar.

**Published in,** in the sidebar, shows the languages the country is live in. Section 12 explains
how it is worked out, and what holding a country does to everything in it.

**Root Area,** in the sidebar, is the area for the whole country. It is set for you when that area
is added, by import or by hand.

**What the country page shows.** With enough claims for percentages (20 by default), the heading
shows the number of claims and officials and the share in the first tier, and the snapshot has a
bar. With fewer, the heading has one line of counts and the snapshot explains why there is no bar.
With one office holder, the page leads with them and their latest claims. Give claims and people
an image for the rows and cards to look right.

## 5. Areas and offices

**Areas** are a country's places, nested: the country, then its counties, then their
constituencies, and so on. **Offices** are its titles, such as Governor or Member of Parliament.
Importing them from a spreadsheet is quickest (section 8). Only super-admins manage them.

### An area by hand

Places > Areas > Create New.

| Field        | What to enter                                                          |
| ------------ | ---------------------------------------------------------------------- |
| Name         | Such as "Nairobi County". One value per language                       |
| Type         | country, region, county, constituency, ward, city or other             |
| Parent       | The area it sits in. The whole-country area has none                   |
| Page         | Automatic, always or never. See below                                  |
| Image        | Optional. The photograph behind the area page's heading                |
| Image Credit | Who took the photograph. It shows under the heading                    |
| Country      | In the sidebar. The parent must be in the same country                 |
| Slug         | In the sidebar. Leave it empty: it is made from the name when you save |

Each country has one area of type **country**, which stands for the whole country. Add it first.
It never has a page of its own.

**Page.** "Automatic" gives an area a page when two or more seats answer for it. A seat is an area
plus an office: if Governor, Senator and Woman Representative all have the area type "county",
every county has three seats and gets a page. A constituency with only an MP gets none: its address
lists its seat instead. "Always" and "never" override this.

**The area page** lists who represents the place: its own seats first, then the seats of places
inside it, such as a county's MPs, and the country's seats, such as the president, last. Its
snapshot and its list of claims add up the place's own seats and those inside it. The country's
seats are left out of both, as their claims are about the whole country. Readers can filter the
list by rating, topic and official.

**Slugs** are the lower-case names in addresses, such as `nairobi-county` in
`/en/ke/nairobi-county`. Each is unique within its country. One cannot be a word the site uses for
its own pages (`officials`, `e`, `p`, `a`, `search`, `feed.xml`, `opengraph-image`) or a national
office's slug. If you change a slug, the old one is kept so old links can redirect.

Payload refuses a parent that would make a loop, such as putting a county inside one of its own
constituencies.

### An office by hand

Places > Offices > Create New.

| Field            | What to enter                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Name, Short name | Such as "Member of Parliament" and "MP". One value per language                                                                                |
| Area type        | The type of area it answers for: county for a governor, country for the president. Empty for an office with no area, such as a party-list seat |
| Holders per seat | Usually 1. More for seats with several members                                                                                                 |
| Order            | Lower comes first. Put the highest office first                                                                                                |
| Slug             | In the sidebar. Made from the name when you save                                                                                               |

An office with area type **country**, or none, is national: its address is `/{lang}/{cc}/{slug}`,
such as `/en/ke/president`.

## 6. Actors and terms

**Actors** are the people, parties and institutions the site tracks. **Terms** are an actor's time
in a seat: an office, and the area for offices that have one. Editors, contributors and
super-admins add them. Importing them from a spreadsheet is quickest (section 8).

### An actor by hand

People > Actors > Create New.

| Field               | What to enter                                                      |
| ------------------- | ------------------------------------------------------------------ |
| Name                | Such as "Achieng Wekesa", or "Umoja Party"                         |
| Kind                | person, party or institution                                       |
| Short name          | Optional, such as a party's initials                               |
| Honorific, Gender   | For a person. Such as "Hon." or "H.E."                             |
| Institution type    | For an institution, such as ministry or agency                     |
| Image, Image credit | A photo from the media library, and who took it                    |
| Biography           | A few lines on who this is. One value per language                 |
| Links               | Their official site and social accounts                            |
| Country, Slug       | In the sidebar. The slug is made from the name when you save       |
| Record Status       | In the sidebar. Starts on **hold**. Set it to **ready** to publish |

A slug is unique in its country, across people, parties and institutions. The actor's address is
`/{lang}/{cc}/e/{slug}`, such as `/en/ke/e/achieng-wekesa`. If you change a slug, the old address
leads to the new one.

**When a person appears on the site.** A person is public once they are ready and their first
term has started. Someone whose only term starts later, a candidate, does not appear.
**On Record Since**, in the sidebar, shows when that is. It is set from their terms. Parties and
institutions appear once they are ready.

**Related**, at the bottom of a saved actor, lists their terms, newest first. For a party it
also lists the terms held for it. **Add new** there starts a term with the actor filled in.
Offices list their holders, areas list the areas in them and their terms, and countries list
their areas, offices and actors, in the same folded section.

An actor named in a term cannot be deleted. Set it to **archived** instead, or change the terms
first.

### A term by hand

People > Terms > Create New.

| Field                          | What to enter                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Actor                          | Who held the seat                                                                                                                                                     |
| Office, Area                   | The seat. Leave the area empty for a national office, such as President. Otherwise choose an area of the type the office answers for, such as a county for a governor |
| Party                          | Their party during this term, an actor of kind party                                                                                                                  |
| Elected on, Starts on, Ends on | Leave **Ends on** empty while they are in office                                                                                                                      |
| Closing summary                | What the term delivered. Written when it ends. One value per language                                                                                                 |
| Successor                      | Who took the seat next                                                                                                                                                |

The actor, office, area, party and successor must all be in one country.

**Stage**, in the sidebar, is worked out from the dates: **candidate** before the term starts,
**current** during it, **past** once it has ended. It changes on its own as the dates pass.
Dates are whole days in UTC: a term is current from the start of its first day to the end of its
last, so in Kenya it changes at 03:00. The site shows the change within the hour.

A seat holds as many people at once as its office's **Holders per seat**, usually one. A term
that would overlap another in a full seat is refused: end the old term first. The new term may
start on the day the old one ends. The check runs when a term is saved: two people saving terms for the
same seat at the same moment could both get through, so check the seat afterwards.

**When a term ends,** set **Ends on**, write the **Closing summary**, and choose the
**Successor**. Then add the new holder's term. The seat's address, such as
`/en/ke/nairobi-county/governor`, then leads to the new holder. The former holder keeps their
page, marked as a former office holder, with the closing summary and a link to the successor.

### What appears on the site

- **Seat addresses** lead to whoever holds the seat today. A seat with several holders lists
  them. An area with only one seat, such as a constituency with its MP, leads to that seat's holder.
- **The officials list**, at `/{lang}/{cc}/officials`, lists everyone in office today. Readers
  can filter it by office, area and party.
- **The country page** shows "Who is delivering" and "Officials" when two or more people hold
  office, and leads with the one holder when there is only one. "Past administrations" appears
  once a term has ended.
- **Area pages** name each seat's holders.

## 7. Claims and topics

**Claims** are what an actor said they would do. Each is rated on its claim type's scale, which
starts as the Delivery scale. **Topics**, such as Health, label claims, and every country shares
them.

### A topic

Claims > Topics > Create New. Give it a name in each language, and optionally a description and a
colour. **Parent** puts it under a broader topic, such as Universal health coverage under Health.
Topics go one level deep: a topic with a parent cannot have topics under it. The slug, in the
sidebar, is made from the name, and the topic's page is `/{lang}/topics/{slug}`, such as
`/en/topics/health`.

### A claim by hand

Claims > Claims > Create New. The form has three tabs: **Claim** holds what was promised and who
promised it, **Source and dates** holds where and when it was said, its deadline and its source,
and **Verification** holds the verdict.

| Field                            | What to enter                                                            |
| -------------------------------- | ------------------------------------------------------------------------ |
| Title                            | The headline, such as "Build 200,000 homes a year". One per language     |
| Statement                        | The exact words, in the language they were said. Never translated        |
| Summary                          | Context for readers. One per language                                    |
| Actor, Co-actors                 | Who made it, and anyone alongside, such as their party                   |
| Term, Area                       | The term it belongs to, and the area when narrower than the actor's seat |
| Topic, Type                      | Leave the type empty for a Promise                                       |
| Said at, Said on                 | Where and when, such as a rally in Kisumu, 2022-06                       |
| Deadline, Deadline in words      | When it is due, and the same in words, such as "End of term"             |
| Source link, Where in the source | A link readers can follow, and the page or section                       |

**Dates** can be a year, a month or a day: `2027`, `2027-08` or `2027-08-09`. Give only what is
known.

**The rating** starts on the starting rating of the claim type's scale, Unstarted for a Promise.
It shows in the sidebar, and changes through claim updates once they arrive.

The slug, in the sidebar, is made from the title in the language of the first save, so add a new
claim in the language whose title should name its address. The claim's page is `/{lang}/{cc}/p/{slug}`, such
as `/en/ke/p/build-200000-homes-a-year`. A renamed slug's old address leads to the new one. If you
clear the slug, it is made again from the title in the language you are editing, so clear it while
editing in the language whose title should name the address.

A claim starts on **hold**. Set it to **ready** to publish it. It is public only once it passes its
checks: it is **verified** (see below), it has a **topic**, a **source** (a link to where it was
said, or a source document), and a **deadline** if its rating needs one. Until then **Why it is not
public**, in the sidebar, says what is missing.

### Verifying a claim

Reviewers, editors and super-admins verify claims. A reviewer can set the verdict and nothing else
on a claim.

1. Open the **Awaiting verification** view: Claims, then the saved views menu above the list. The
   dashboard's **Awaiting verification** card counts the claims in it and links there too. The
   card is hidden when no claim is waiting.
2. Open a claim, then its **Verification** tab. It shows the statement in its source document,
   with the words highlighted. If the statement is not in the document word for word, it says so.
3. Set the **Verdict**:
   - **verified**: the actor said it, as the statement records.
   - **false** or **misleading**: they did not, or not as recorded.
   - **unverified**: not checked yet.
4. Write the **Rationale**: how you checked it. It shows on the claim's page, in each language you
   write it in. Add a link under **Report** if a fact-check report was published.
5. Save.

The date and who set the verdict are filled in for you. The site shows the date and the rationale,
credited to PromiseTracker. It never shows who verified a claim.

A claim found **false** or **misleading** is never published and never deleted. Archive it to put it
away.

### Verifying in Meedan Check

When the deployment verifies in Check (`PT_PLUGINS` includes `check` and `PT_VERIFICATION=check`),
fact-checkers work in the Check workspace, not here:

- A new claim is sent to Check as an item of type Claim, starting as **Unstarted**. Its **Check**
  section, in the sidebar, shows the item and a link to it, filled in within a minute or so.
- When a report is published in Check, the claim takes the verdict for the item's status, the
  report's text as its rationale, and the report's date. A report unpublished in Check makes the
  claim unverified and puts it on **hold**, and editors get an email.
- The **Verdict**, **Date**, **Rationale** and **Report** fields are read-only. Reviewers can no
  longer set a verdict. Change it in Check. Only a super-admin can override it here, and that is
  logged. While the report stays published in Check, the next sync, within 15 minutes, puts its
  verdict back.
- A claim put on **hold** because its report was unpublished stays on hold when someone saves it.
  An editor releases it by setting it to **ready**.
- The **Check** section shows the report's state and when the claim was last synced.

#### Setting up Check

A super-admin fills these in once, under Administration > Settings > Check. Each plugin has its
own tab there. They can be filled in before the plugin is switched on: until then the tab says it
is not in use.

| Field                 | What to put                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------- |
| Workspace             | The workspace's short name, from its address: `checkmedia.org/{name}/all-items`          |
| API key               | A key from the workspace's settings. Stored encrypted, and shown as `********`           |
| Webhook secret        | Any long random text. Stored encrypted                                                   |
| Statuses and verdicts | Each of the workspace's statuses with its verdict. The default workspace's are filled in |

Then, in the workspace's settings in Check, add a webhook for report events to
`{site address}/api/plugins/check/webhook`, with the webhook secret as its `Authorization` header.
Verdicts also arrive every 15 minutes without it, so a missed webhook catches up.

Statuses are managed in Check, and each workspace defines its own. Give each one the verdict that
fits what it means in that workspace, by its id. The error at start-up names any status with no
verdict, with its label and id. A custom status's id is a number.

The PesaCheck promise workspace uses its statuses as promise ratings, so a published report there
means the promise was checked:

| Status in Check | Id               | Verdict    |
| --------------- | ---------------- | ---------- |
| Completed       | `verified`       | verified   |
| In Progress     | `in_progress`    | verified   |
| Behind Schedule | `not_applicable` | verified   |
| Stalled         | `false`          | verified   |
| Unstarted       | `undetermined`   | verified   |
| Unchecked       | `1764592506934`  | unverified |
| Unverified      | `1764591532014`  | unverified |

Add a status in Check, and give it a verdict here before the next deploy: PromiseTracker refuses
to start while a status has none. If it already refuses, take `check` out of `PT_PLUGINS`, start
it, give the status a verdict under Settings, then put `check` back.

### Rating a claim

A claim's rating changes only through a **claim update**: a dated entry in its public history.
Editors and super-admins add them. Nobody types a claim's rating: the **Current rating**, **Rated
on**, **Last reviewed** and **Updates** fields in the claim's sidebar are worked out from its
published updates every time one is added, changed or removed. A new claim starts on its scale's
starting rating, such as **Unstarted**.

To rate a claim:

1. Add the evidence first, under Claims > Evidence: a title, its kind (document, dataset, social
   post or article), the publisher, the date, and a **link** or an uploaded **file**. Write the
   **finding**, one line on what it shows. Links are shown on the site, never opened by the server.
2. Claims > Claim updates > Create New. Choose the **Claim**, the **Date** it happened (a year, a
   month or a day, and it can be long before today), and the **Rating** as of that date. The
   **Rating** lists the chosen claim's scale, each with its colour, so choose the claim first.
   Retired ratings are not offered. Changing the claim clears a rating its scale does not have.
3. Write the **Title** and the **Narrative**: what happened and how we know. Both can be written in
   each language.
4. Add the **Evidence**. An update that changes the rating needs at least one piece.
5. **Kind** fills itself in: **first rating** for a claim's earliest update by date, **change** for
   the others. The site works it out again when an older update is added.
   Choose **correction** when the update fixes our own earlier mistake. The site labels it as a
   correction.
6. **Attribution** credits a citizen who sent the update in, only with their consent.
7. Set it to **ready** and save. An update on **hold** changes nothing.

An update saved as a **draft** changes nothing until you publish it. Neither does a draft of
changes to a published update.

Evidence is checked when you save an update that counts, against the update before it by date.
Evidence in the trash does not count. Adding an older update, or changing,
holding or removing one, does not check the later ones again, so look at the timeline afterwards. You can always put an update on hold or move it
to the trash; it is checked again when you release or restore it.

A claim moves to another claim type only if the new type's scale has every rating its updates give.

Deleting a piece of evidence for good takes it off every update that cites it, and a claim whose
only source it was comes off the site. Prefer the trash, which can be undone.

A rating that a claim carries, or that any of its updates gave, cannot be deleted from its scale,
even if the update is in the trash. Retire it instead, so the history keeps its meaning.

Removing an update, or holding it, puts the rating back to the latest update left, or to the
starting rating if none is.

**Confirm rating.** When you check a claim and find nothing new, use **Confirm rating** in the
claim's sidebar. It records a rating review and moves **Last reviewed** to today, without a public
update. The dashboard's **Longest since review** card lists the claims not reviewed for the longest
time, those never reviewed first. It is hidden when there are no claims.

Every update that changes a rating, and every confirmation, is kept under Claims > Rating reviews,
with who did it and when. Reviews are internal. Nobody edits them.

Deleting a claim for good, from the trash, deletes its updates and reviews with it.

### The key claim

On an actor, the collapsed **Key claim** section picks the claim that matters most, with a note on
why. It shows first on the actor's page, after the photograph: the claim's image, rating, topic,
place and deadline, its summary, and your note in a box headed "Why this one". Write the note about
why this claim matters to the people the office serves; the claim's own summary says what it is.

**A past office holder's page** shows the archived record: when the term ended, a link to who
holds the seat now (the term's **Successor**), and the term's **Closing summary**. The summary's
first sentence becomes its headline, so make it the verdict, such as "Thirty-one of eighty-eight
promises kept over five years." Every claim is listed with its final rating.

### What appears on the site

- **The claim page** opens on the claim's **Image**, with its rating and tier. Below are who made
  it, where it was said, by when, the exact words and the summary, beside a panel with the rating,
  when it was last reviewed and first published, and how many times it changed. **How the rating
  changed** draws the claim's path from when it was made, through each rating, to its deadline.
  Corrections do not appear on that path; they are in the full history. The **Evidence** of every
  published update follows as a table with each item's kind, publisher, date and **Finding**, then
  how to cite the claim. Give evidence a **Thumbnail** and it shows beside the row.
- **The rating history page**, `/{language}/{country}/p/{claim}/history`, lists every published
  update as a row: the rating it moved from, the rating it moved to, why, and the first piece of
  evidence added with it. A correction reads "Correction" in the From column.
- **The actor page** shows the key claim, the record so far, their claims as a table that readers
  can filter by rating and topic and sort, and **Latest changes**: the three latest updates on their
  claims, as cards with each claim's image. A past office holder's page is their archived record.
- **The topic page** shows the topic's figures in each country, and its claims.

**Counts or percentages.** Below 20 claims, figures show as counts, such as "1 of 3", not
percentages. Change the number in Public site > Site settings > Display.

## 8. Importing from a spreadsheet

Imports > Imports > Create New.

1. **Upload** a CSV or Excel file, up to 5 MB and 10,000 rows. Excel files are read from their first
   sheet.
2. Choose the **Country** and what **The file holds**: areas, offices, actors, terms, claims or
   claim updates.
3. **Save.** The file is read, and the **Mapping** fills in: which column fills each field. It comes
   from a saved mapping whose columns all appear in the file, or from column headings named like the
   fields, such as "Name", "Type", "Parent", "Area type" or "Name (fr)".
4. **Check the mapping.** Add a row for any column it missed, or fix one it got wrong. A field such
   as `name:fr` takes the French name.
5. Set **Next step** to **Preview** and save. Nothing is saved yet. The preview counts the rows that
   would be created, updated or skipped, and **Errors** lists problems by spreadsheet row, with the
   headings as row 1.
6. Fix the file or the mapping, and preview again, until it is right.
7. Set **Next step** to **Import** and save. The rows are saved in the background. **Status** shows
   "done" and **Result** shows the counts when it finishes. Reload the page if it still says
   "queued".

To keep a mapping for the next file, type a name in **Save mapping as** before you import. It
appears under Imports > Saved mappings.

**Importing the same file again** updates or skips rows rather than adding duplicates: each row is
matched by country and slug.

**Areas must come after their parents.** List the whole-country area first, then counties, then
constituencies. A row whose parent is missing, or further down, is reported as an error. So is a
row whose parent's row failed.

**An empty Parent cell keeps the area's current parent.** To move an area, give its new parent. An
area cannot be detached from its parent by import: do that by hand.

**The preview checks what the import checks:** required values, slugs, parents, and the rules on
slugs and the whole-country area. A save can still fail for a reason the preview cannot see, such
as someone else changing the same records in between.

### Spreadsheet layout

Areas, one row per area:

| Name           | Type         | Parent         | Code |
| -------------- | ------------ | -------------- | ---- |
| Kenya          | country      |                | KE   |
| Nairobi County | county       | Kenya          | 047  |
| Kibra          | constituency | Nairobi County |      |

Offices, one row per office:

| Name      | Short name | Area type | Holders per seat | Order | Name (fr)  |
| --------- | ---------- | --------- | ---------------- | ----- | ---------- |
| President | President  | country   | 1                | 1     | Président  |
| Governor  | Governor   | county    | 1                | 2     | Gouverneur |

Actors, one row per actor. Import parties before the terms that name them:

| Name           | Kind   | Honorific | Gender | Biography            | Biography (fr)           |
| -------------- | ------ | --------- | ------ | -------------------- | ------------------------ |
| Umoja Party    | party  |           |        |                      |                          |
| Achieng Wekesa | person |           | female | Governor since 2022. | Gouverneure depuis 2022. |

Terms, one row per term. Import the areas, offices and actors first. Name each record by its name
or its slug. Dates are written as YYYY-MM-DD:

| Actor          | Office   | Area           | Party       | Starts on  | Ends on    | Successor      |
| -------------- | -------- | -------------- | ----------- | ---------- | ---------- | -------------- |
| Baraka Njoroge | Governor | Nairobi County | Umoja Party | 2017-08-21 | 2022-08-25 | Achieng Wekesa |
| Achieng Wekesa | Governor | Nairobi County | Umoja Party | 2022-08-25 |            |                |

A term row matches an existing term by its actor, office, area and start date, so importing the
same file again updates rather than duplicates. Imported actors start on **hold**: set each to
**ready** to publish it.

Claims, one row per claim. Import the actors and add the topics first. Name the actor, topic and
area by name or slug. Dates can be a year, a month or a day:

| Title                     | Actor          | Topic   | Said on | Deadline | Deadline in words |
| ------------------------- | -------------- | ------- | ------- | -------- | ----------------- |
| Build 5000 homes in Kibra | Achieng Wekesa | Housing | 2022-07 | 2027     | End of term       |

A claim row matches an existing claim by its slug, made from the title unless a Slug column gives
one. Imported claims start on **hold**. A **Verdict** column (verified, false, misleading or unverified) and a
**Rationale** column set the verification. Only someone who may set a verdict can import them.

Claim updates, one row per update. Import the claims first, and name each by its title or slug.
The rating is the slug of a rating on the claim's scale:

| Claim                    | Date    | Rating      | Kind       | Title                        | Evidence link                       | Evidence title |
| ------------------------ | ------- | ----------- | ---------- | ---------------------------- | ----------------------------------- | -------------- |
| A clinic in every county | 2023-02 | in-progress |            | Work starts on ten clinics   | https://example.org/clinics-tender  | Tender notice  |
| A clinic in every county | 2024-01 | in-progress | correction | We counted the clinics wrong | https://example.org/clinics-recount | The recount    |

An update row matches an existing update by its claim and date. A row can name one piece of
evidence, with **Evidence link**, **Evidence title**, **Evidence kind**, **Evidence publisher**,
**Evidence date** and **Evidence finding**. Evidence with the same link is reused, unchanged, and
otherwise added. Imported updates start on **hold**, and are checked for evidence when you
release them. A row for an update that is already **ready** and changes the rating with no evidence
fails, in the preview too. A row whose update is in the trash fails: restore it, or delete it for
good, first. An unchanged row keeps a rating retired since. Only those who rate claims can import
them.

`tests/fixtures/kenya-areas.csv`, `kenya-offices.csv`, `kenya-actors.csv`, `kenya-terms.csv`,
`kenya-claims.csv` and `kenya-claim-updates.csv` in the repository are full examples. The people in
them are fictional.

## 9. Area outlines

An outline is the shape of an area on a map, kept for the maps in version 2. It is a **GeoJSON**
file, usually ending in `.geojson`, not an image. Boundary data comes from sources such as a
country's electoral commission or OpenStreetMap, and many need crediting.

1. Places > Boundaries > Create New.
2. Upload the `.geojson` file. It must be a Polygon, MultiPolygon, Feature, FeatureCollection or
   GeometryCollection, up to 10 MB.
3. Fill in **Source**, such as "IEBC", and **Licence**, such as "ODbL 1.0". Both are required.
4. Save, then open the area. In the collapsed **Map** section, choose the file under **Outline**.

The Map section also holds the area's centre, as latitude and longitude, and its bounds. All of it
is optional.

## 10. Documents

Documents hold source material, such as a manifesto, a speech, a budget or a report. Only signed-in
staff can see them. Their text is read in the background, ready for finding claims.

Sources > Documents > Create New.

1. Fill in the **Title** and **Country**, and if you know them the **Actors**, **Language**,
   **Publisher** and **Date**. **Type** says whether claims come from it or it is evidence about
   them.
2. Choose how to **Bring it in**:
   - **Uploading a file.** Under **File**, upload a PDF, Word, Excel, PowerPoint, OpenDocument,
     RTF, EPUB, text, Markdown or HTML file, or choose one already uploaded. **Link** is optional,
     and is only shown, never fetched.
   - **Fetching a link.** Paste an `https://` link in **Link**. The server fetches it once and keeps
     the file, so the document stays even if the page changes or goes.
3. **Save.** The **Status** in the sidebar moves through **Waiting**, **Fetching**, **Fetched**,
   **Reading** and **Read**. Reload the page to see it change. Once it says **Read**, the **Text**
   holds the document's text, with every accent and character kept.

The Documents list shows each document's status and message, so you can see which need attention.

**A file is checked before it is kept.** Its first bytes, its type and its extension must agree:
a picture renamed `.pdf` is refused, and so is any SVG file. The message says why.

**A file is stored once.** Uploading a file that is already stored is refused with the name it is
stored under: choose that one instead. Two links to the same file share one stored copy. The files
are under Sources > Source files, where you can add a **Credit** for a file. Replacing a file keeps
the one before it in the file's version history.

**Links are fetched safely.** Only `https://` links are fetched, never addresses inside a private
network, and each redirect is checked the same way. A file must arrive within 5 minutes.

**When a step fails**, **Status** says **Failed** and **Message** says why. A link that is gone, or
a file nothing can read, fails at once. A site that is down or asks us to wait is tried again
later, up to 3 runs, and the message says when. When a document fails for good, whoever added it
gets an email. Fix the file or link and save to start again. Changing only the title or other
details does not start it again.

**PDF, Word, Excel, PowerPoint, OpenDocument, RTF and EPUB files** are read by the Tika plugin,
when the server runs it. Text, Markdown, CSV and HTML are always read. An Excel file added here is
read as text, as a document. To bring its rows in as records, use Imports instead, section 8.

A file Tika cannot read, because it is damaged or has a password, fails at once and the message
says which. Save a new copy, without a password, and upload that.

**Setting up Tika.** A super-admin sets the Tika server's address once, in Administration >
Settings > Tika, such as `http://tika:9998`. The address is stored encrypted and shows as
`********` after saving. Saving the page without retyping it keeps the address. Until it is set,
those documents fail with a message saying so. `/api/health` shows whether Tika answers.

### Finding claims with AI

When the server runs the AI plugin, a document whose **Type** is a source of claims goes to AI as
soon as it is read. Evidence is never sent. The **Status** moves on to **Finding claims**, then:

- **Claims found**: AI found candidate claims, and the **Message** says how many wait for review.
- **Needs review**: AI found nothing whose quotes are in the text. Check the document, or add its
  claims by hand.
- **Failed**: AI could not be reached, or the account has no credit left. The **Message** says
  which. A vendor that is down or busy is tried again later, up to 3 runs.

Each run is an **extraction**, under Sources > Extractions. It records the model, the prompt
version, the tokens used and what AI found. Nobody can edit or delete one. To run AI again, open
the document and press **Find claims again** under **AI**. The new extraction joins the earlier
ones.

**Every quote is checked.** AI must copy the words it relies on from the document. A candidate
whose quotes are not in the text, word for word, is dropped before anyone sees it. Spacing and
capital letters may differ. Accents and every other letter must match.

**Reviewing candidates.** Editors, reviewers and super-admins open an extraction to see each
candidate with its quotes highlighted in the document's text. For each one:

- **Accept** makes it a claim as it stands.
- **Edit and accept** lets you change the title and summary, choose which quote is the
  statement, and choose the topic first.
- **Reject** asks why, so the next reviewer can see the reason.

An accepted candidate becomes a claim **on hold** and **unverified**, with the document as its
source. Under "How it was found" it says **ai**, with the candidate's confidence, and you as the
person who entered it. It then goes through verification and rating like any other claim, section
7. The claim names the actor from the document's **Actors**. Add them to the document before
reviewing. With more than one, you choose for each claim.

**Setting up AI.** The server chooses the model with `PT_LLM_MODEL`, such as
`google:gemini-2.5-pro`. A super-admin pastes that vendor's key in Administration > Settings > AI.
The key is stored encrypted and shows as `********` after saving. **Address** is needed only for
Ollama, or for a proxy in front of the vendor. The server sends a small test request at start-up
and on health checks, so `/api/health` shows the AI plugin as degraded when the key is wrong or the
account has run out of credit.

## 11. Site settings

Public site > Site settings. Editors and super-admins can change these.

| Tab                   | Holds                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------- |
| Site                  | The site's name, the one-line description, and the longer explanation shown collapsed |
| Navigation and footer | Links in the header and the footer, and the footer's "about" text                     |
| Homepage picks        | A real claim, the In focus theme, and the featured place                              |
| Country picks         | The actors and claims each country page shows under In focus                          |
| Display               | When figures switch to percentages, and which sections to force on or off             |
| Interface text        | The words on buttons, menus and notices. Leave a box empty to use the default shown   |

These are per language: switch language at the top right to edit another. Interface text in a
language with no translation shows in English.

The header names the first three countries. The rest are listed under a menu whose label is
"More countries" in Interface text, "More" by default.

**Links.** Write a link to a page on this site as a path, such as `/methodology`. It opens in
the reader's language, so one link serves every language. A full address, such as
`https://pesacheck.org`, a file such as `/feed.xml`, and paths under `/api` or `/admin` are left
as they are.

**What the homepage shows from your picks.** The real claim shows its photograph, if it has one,
and where it applies. In focus shows the theme's first four claims as cards with their
photographs, then the people who hold the featured place's seats today, with their records, and
the place with everyone's claims added up. Give claims and people an image for the cards to look
right. The search box suggests the featured place, the real claim's actor and its topic.

**Picks** show only while they are published in the reader's language. A claim on hold, or a
theme not translated yet, is left out there until it is. Country picks must be actors and claims
in that country.

**Sections.** Each section of the homepage, country, actor and claim pages shows only when it has
something to show: "Who is delivering" needs two or more office holders, Latest analysis needs an
article, and so on. Under **Display**, the sections are grouped by page. Set one to **Always** to
show it even when its rule would leave it out, or **Never** to hide it. A section with nothing in
it never shows, even set to **Always**.

### Themes

Public site > Themes. A theme follows one subject across countries, such as water and sanitation.
Give it a **Title**, an **Introduction**, an **Image**, the **Claims** you pick, in order, and the
**Countries** it covers. Its page, `/{language}/themes/{slug}`, shows the claims and the figures in
each country. Only published claims appear. On the homepage's In focus, a theme shows when it
covers two or more countries, or the site has one country.

### Articles

Public site > Articles. An article is analysis of one **claim**, **actor** or **country**, chosen
under **About**, in the article's country. It shows under Latest analysis on that claim's or
actor's page, newest first by **Date**, and has its own page at `/{language}/{country}/a/{slug}`.
A **Byline** is optional. Tick **Hide the byline** to keep one you entered off the site.

### Pages

Public site > Pages. Pages such as About or Methodology live at `/{language}/{slug}`. Choose a
**Parent** to put one under another, such as `/en/resources/guides`, up to three deep. The order
of the list is the order pages are shown in under their parent. A slug cannot be two letters long,
since those are countries, or one of the site's own words, such as `topics`, `themes`, `search`
or `officials`.

A page with **Link to a sister site** set is a marked link: its address leads to that site, and
lists of pages mark it as leaving PromiseTracker. The homepage's "How a rating is decided" links to
the page with the slug `methodology`.

**How a page is laid out.** Give a page an **Image** and its title and summary sit over the
photograph. The text is laid out from how you write it:

- The paragraphs before the first heading are the opening, set large. Keep it to a sentence or two.
- A heading followed only by a numbered list becomes a box beside the opening, such as "In short".
  Only the first such section does. Any later one reads as an ordinary section.
- When every other section is short, a few sentences each, they sit side by side. A longer section
  makes the whole text read straight down.

The `methodology` page also shows every rating on the site's scale, tier by tier, with its
definition and whether it needs a deadline. It comes from Rating scales, so it is never out of date.

### Links and images in an article or page

In the body, **Link** can point at a web address or at another record: a claim, actor, article,
theme, page or country. A link to a record follows it when its slug changes. When the record is
not public in the reader's language, the reader sees the link's words without the link. Images
added with **Upload** show at their saved size, with their **Alt text**.

A renamed article or theme keeps its old address: readers who follow it are sent to the new one.

### Partners and sister tools

Public site > Partners lists who we work with, and Sister tools lists other tools from PesaCheck.
Both show on the homepage, in the order of the list.

## 12. Publishing: what is public, and when

Every country, actor and claim has two things in the sidebar.

- **Record Status** is what you want: **ready**, **hold** or **archived**. New records start on
  hold.
- **Published in** is what the system works out: the languages the record is live in.

A record is live in a language when all of these hold:

1. It is **ready**.
2. It is **published in that language** (see "Saving and publishing" below).
3. Its required text has a value in that language, such as a claim's title.
4. Everything above it is live in that language. A country is above its areas, actors, documents
   and claims. An actor is above their claims, and a claim's source document is above it.
5. It passes its own checks: a claim needs a topic, a source, and a deadline if its rating needs
   one. A person needs a term that has started.

### Saving and publishing

Countries, actors and claims are saved one language at a time. The language menu at the top right
chooses which.

- **Save Draft** keeps your changes without putting them on the site.
- **Publish in English**, or the language you are in, makes this language's text live.
- The arrow beside it has **Publish in all languages**, for when every translation is ready.

A record published in English and saved only as a draft in French is live in English only. A reader
on the French page sees a short "not available in this language" notice with a link to English.

### Holding and releasing

Setting a record to **hold** takes it off the site, and with it everything under it. Hold a country
and all its actors and claims leave the site within seconds. Hold an actor and their claims leave
with them.

Setting it back to **ready** brings back only what was not held on its own. A claim you held
yourself stays held when its country is released.

Documents start **ready**, since they are never public themselves. Hold a document, such as a
manifesto found to be fake, and every claim drawn from it leaves the site.

### Archiving, the trash and emails

**Archived** is for records that should stay in the system but not on the site, such as a
withdrawn claim. Delete only what was added by mistake.

**Delete** moves a record to the **trash**, where it is off the site and can be restored.
Each record type's list has a trash view. Only a super-admin can delete a record for good, from the
trash.

Editors and super-admins get an email when a record is archived or restored, and when a country is
put on hold.

### When something is not public

Look at **Why it is not public** in the sidebar of a claim, then at **Published in** on its actor
and country. If a whole country seems missing, check its record status first.

### When changes appear on the site

A saved change appears on the site at once: the pages it affects are refreshed when the save
completes. If a page still shows old content, reload it once. Pages that name office holders also
refresh every hour, so a term that starts or ends on its date shows within the hour.

A developer can work out every record's published status again with `pnpm publishing:recompute`,
after changing the languages the site runs in.

## 13. Search

The site's search, at `/en/search` and from the magnifying glass in every page's header, finds
areas, actors, claims and topics. A search for a place lists everyone who represents it today: the
national seats, the seats of the areas above it, its own seats, and the seats of every area inside
it. A search for "Nairobi" shows the president, the deputy president, Nairobi's governor, senator
and woman representative, and the MP of each of its constituencies. A search for a whole country
shows only its national seats, since everything else is inside it.

Search ignores accents, so "Senegal" finds "Sénégal", and still matches a name with a letter
wrong or missing, such as "Nairbi". It searches in the page's language only.

### What is in it

**Administration → Search index** holds one entry for each area, actor, claim and topic, with its
title in each language it is published in. You do not edit it: it follows the publishing rules in
section 12. A record on hold, archived or in the trash has no entry, and comes back when it is
public again. A claim with only an English title is found in English and not in French. A topic is
found in each language it has a name in.

### Rebuilding the index

The index keeps up by itself. If results look out of step with the site, a super-admin can rebuild
it: open **Search index**, choose **Reindex**, then the record types to rebuild, and confirm.
Search may miss records for the few seconds it takes. After this release reaches a site that
already has records, rebuild it once, since the index starts empty.

### Searches that found nothing

**Administration → Search log** lists every search: the words, the language, the country if one
was chosen, and how many results it found. It records nothing about who searched. People sometimes
type names or phone numbers into a search box, so only editors and super-admins can open the log.

To see the searches that found nothing, add the **Searches that found nothing** widget to your
dashboard: choose **Edit Dashboard**, then **Add Widget**. It lists the last 30 days' searches with
no results, most often first. A place that keeps appearing may be missing from the record, or
spelt another way. Add the area, or check how its name is spelt.

## 14. Submissions and the newsletter

Readers send updates about a claim from the **Send it in** form under every claim: new evidence,
a correction, or a note that something has changed. They need no account. Each form is checked
by the site itself, with no outside service, and each connection can send ten forms an hour.

### Moderating

**Claims → Submissions** lists what readers sent, newest first. Moderators, editors and
super-admins can open it. Add the **Submissions** widget to your dashboard to see how many are
waiting and how many have changed the record. Its link opens the ones waiting. Moderators also
get an email each morning when new submissions came in the day before.

Open a submission to read it and its files. Then set **Status**:

- **accepted**: it should change the record. Saving makes a draft claim update on the claim, with
  the reader's words as its narrative. The sender is credited by name only if they gave a name and
  ticked the box agreeing to it. An editor then finishes the update, with a rating and evidence,
  and publishes it. Nothing is public until then.
- **rejected** or **spam**: nothing changes. These are deleted after 180 days.

Who decided is recorded. **Note** is for moderators and is never shown publicly.

### The sender's details

A name and a way to reach the sender are optional, and never published. If a sender asks for
their details to be deleted, clear **Name** and **Contact** in the **Sender** section and save.
The scrambled network address cannot identify anyone, and stays. If the submission was already
accepted with the sender credited, also clear **Attribution** on its claim update.

### The newsletter

The sign-up at the bottom of every page stores the address and sends a confirmation email. Nobody
is subscribed until they open the link in it. Super-admins see the list in **Administration →
Newsletter sign-ups**, and delete an entry when someone asks to leave.

Both forms link to the privacy notice at `/{language}/privacy`, which says what is collected and
why.
