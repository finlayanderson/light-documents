# Light documents

Links to the current manuals, DMX charts, datasheets and firmware of 86 film, TV and stage lights, checked against the manufacturers' sites every week.

Only links are kept here: the files belong to their manufacturers, and this project is not connected with them. Read the manufacturer's own instructions before updating a light, as a wrong or interrupted update can disable it.

## The list

`catalogue.json` holds the documents and, under `makers`, each manufacturer's support page and how its lights take new firmware. A `file` of `null` means there is only a web page. An entry marked `withdrawn` must not be used.

## The weekly check

Every Monday the check reads the manufacturers' sites and opens a pull request if anything changed. Nothing reaches the list until it is merged. If a site cannot be read, its entries stay as they were and the run fails. Robe and Cineo are looked at by hand.

To refuse a change, add the entry's id and the reason to `hold.json` on `main`:

```json
{"etc.example.firmware": "4.3.1 was withdrawn by the manufacturer"}
```

## Running it yourself

Needs Node.js 22 or later.

```sh
node check.mjs              # every manufacturer, about four minutes
node check.mjs nanlux etc   # some of them
node approve.mjs            # accept what was proposed; add ids to accept only some
node --test                 # check the list
```

Each manufacturer has a reader in `makers/`. Mend that file when its site changes.
