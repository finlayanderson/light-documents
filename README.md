# Light documents

Links to the current manuals, DMX charts, datasheets and firmware of 86 film, TV and stage lights, checked against the makers' sites every week.

**Only links are kept here.** Every file belongs to its maker and is downloaded from its maker. This project is not connected with any of them. Before updating a light, read the maker's own instructions: a wrong or interrupted update can disable it.

## The list

`catalogue.json` is the list. Each entry has:

| Field | What it holds |
|---|---|
| `id` | A name that stays the same from version to version |
| `modelIds` | The lights it covers, by the ids in `lights.json` |
| `kind` | `firmware`, `manual`, `quick-guide`, `dmx`, `datasheet` or `release-notes` |
| `title`, `version`, `date` | As the maker gives them; `null` when it does not |
| `file` | The link, file type, size and SHA-256. `null` when there is only a web page. Size and SHA-256 are `null` when the maker's site asks programs not to fetch the file |
| `page` | Where the maker publishes it |
| `part` | What the file is for, when that is not the light itself, such as a separate dimmer |
| `withdrawn` | Why it must not be used any more |

`makers` holds each maker's support page, the day it was last checked, and how its lights take new firmware.

## How it stays current

Every Monday the check reads the makers' sites.

- **Something changed:** it opens a pull request that lists each change. Nothing reaches the list until a person merges it.
- **Nothing changed:** it only records the day of the check.
- **A site could not be read:** the run fails and names the site. That maker's entries stay as they were.

The check keeps to each site's `robots.txt` and the delays it asks for. Robe and Cineo are looked at by hand.

## Refusing a change

The newest file is not always the right one. To keep an entry as it is, add its id and the reason to `hold.json` on `main`:

```json
{"etc.example.firmware": "4.3.1 was withdrawn by the maker"}
```

The next check leaves it out of the pull request. Remove the line to follow the maker again. To warn people off a file already in the list, set `withdrawn` on its entry.

Do not edit the `proposed-changes` branch: each check writes it afresh.

## Running it yourself

Needs Node.js 22 or later, and no packages.

```sh
node check.mjs                 # every maker, about four minutes
node check.mjs nanlux etc      # some makers
node approve.mjs               # accept everything proposed
node approve.mjs <id> <id>     # accept some of it
node --test                    # check the list itself
```

Each maker has a small reader in `makers/`. When a maker changes its site, that is the file to mend.
