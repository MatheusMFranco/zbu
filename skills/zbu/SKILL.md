---
name: zbu
description: Extracts a Zone of Base Universe file (.zbu, a UTF-8 JSON) from a book, screenplay, PDF or story text. The file holds character sheets, constellations (groups, families, factions and the relations between characters), places, chapters and master scenes with what each character does in each scene. It is ready for character-sheet and constellation frontends and for game engines (Unity, Godot, Unreal, web, iOS, Android). Use it when someone sends a story (PDF, .txt, .md, .docx, .epub or pasted text) and asks for characters, relations, a character tree or constellation, character sheets, master scenes, scenes per character, or "the zbu/JSON file" of the story. Also use it to update an existing .zbu with new chapters.
---

# Story → Zone of Base Universe

You receive a story and deliver **one valid `.zbu` file**. The format is defined in `reference/SPEC.md` and `reference/zbu.schema.json`; read the SPEC before the first extraction in a conversation. A small, complete example is in `reference/example.zbu`.

The scripts in `scripts/` only need Node 18 or newer:

- `split-chapters.mjs` splits the book into chapters.
- `merge.mjs` joins the parts and resolves aliases.
- `validate.mjs` checks the schema and the references.

Run them from this skill's folder or pass the full path.

Write the file's text (summaries, bios, beats, notes) in the language the person uses with you, unless they ask for another one, and set `meta.language` to it.

## What the file must contain

| Part | Content |
|---|---|
| `meta` | `id` (slug of the title), `title`, `language` (the language you write the summaries in), `source` (`kind`, title, author, year). |
| `world` | Name, era and `rules`: the rules of the world, one per sentence (magic, technology, society). |
| `groups` | The constellations: families, houses, schools, factions, teams, species. Give each one a different `color`. |
| `places` | Places as a tree (`parent`), from large to small. Only those that have a scene or matter to someone. |
| `characters` | Every named character who **does** something, plus the mentioned ones who matter to the plot. |
| `relations` | Kinship, romance, friendship, mentorship, rivalry, enmity and opinions, always grounded in the text. |
| `chapters` | One per chapter of the book, with `summary` and `focus`. |
| `scenes` | The master scenes of each chapter, with `beats` for each character present. |

Dialogues (`dialogues`) are left out unless the person asks for them and the text is theirs (see **Rights**).

## Step by step

Create a working folder (`zbu-work/<id>/`) and write everything to files, never to the chat: a novel produces a JSON of hundreds of KB.

### 1. Text

- **PDF:** use whatever your environment offers: a PDF tool or skill, `pdftotext -layout`, or `pypdf` in Python. If the PDF is scanned and the text comes out empty, run OCR (`ocrmypdf`, Tesseract or the operating system's OCR).
- **.docx and .epub:** convert to text.
- **Pasted text:** save it as is.

Save it as `source.txt` and check that accents and paragraph breaks survived.

### 2. Chapters

```sh
node scripts/split-chapters.mjs zbu-work/<id>/source.txt zbu-work/<id>/chapters
```

Read `chapters/index.json`. If the split went wrong (one chapter with 30,000 words, or 200 chapters of 50), adjust with `--words` or cut by hand. Each chapter's id is the one in the index (`c01`, `c02`, ...).

### 3. Census

Go through the whole book once, quickly, and build three lists, saved in `registry.json`:

- **characters:** id, canonical name and every alias;
- **groups;**
- **places.**

This fixes the ids **before** extraction, so that "Harry", "Potter", "the boy" and "Mr. H. Potter" all become `harry_potter`. The aliases also go to `aliases.json`, as `{"aliases":[{"from":"the_boy","to":"harry_potter"}]}`, which the merge uses to fix ids that slip through.

### 4. One chapter at a time

For each `chapters/cNN.txt`, write `parts/cNN.json`, a **partial** and valid zbu file. It holds:

- the `chapter` (`id`, `n`, `title`, a `summary` of 2 to 4 sentences, `focus`, `places`);
- the chapter's `scenes` (rules below);
- the characters, groups and places that are **new** in the chapter. For the ones that already exist, only the fields the chapter reveals;
- `stages` with the importance of each character present in this chapter;
- `timeline` for what changes someone's life: death, a move, a new position, a revelation;
- the `relations` the chapter shows, with `since: "cNN"` when the relation starts there, and `evidence: [{chapter, note}]`.

After each part, run `node scripts/validate.mjs parts/cNN.json` and fix the errors. In parts, warnings about references to chapters or places from other parts are expected.

For long books, work in batches of 3 to 5 chapters. If you can use subagents, give each one a chapter, along with `registry.json` and these rules.

### 5. Merge

```sh
node scripts/merge.mjs zbu-work/<id>/<id>.zbu zbu-work/<id>/parts/*.json --aliases zbu-work/<id>/aliases.json
```

### 6. Consolidate

With the whole book in view:

- Write `summary`, `bio`, `personality` and `appearance` for each character, and set the `role` (rubrics below). The bio covers the whole book and is written in your own words.
- Review the relation weights: the last chapter in which the relation appears decides.
- Anyone left with no relation gets at least one, if the text allows. If it doesn't, they are probably `mentioned`.
- Fill in `meta`, `world` and the group colors.

### 7. Validate and deliver

```sh
node scripts/validate.mjs zbu-work/<id>/<id>.zbu
```

Repeat until it prints `OK`, and read the warnings. Then report:

- the file's path;
- the numbers (characters, groups, relations, chapters, scenes);
- what was left out or is uncertain;
- how to open it. For engines and frontends, point to the "Reading it in each engine" section of the SPEC.

## Rubrics

**Ids.** Use ASCII snake_case of the fullest name: `harry_potter`, `minerva_mcgonagall`, `hogwarts`, `hogwarts_great_hall`. Scenes are `cNN_sMM` and chapters `cNN`. An id never changes after the census.

**Who gets in.** Every named character who acts or speaks. Animals and creatures that act also get in (`kind: "animal"` or `"creature"`). Characters who are only mentioned get in when they matter to the plot or to the family tree (`role: "mentioned"`). Use `kind: "collective"` only when the text treats a group as a single actor, such as "the crowd" or "the guards". Always prefer individuals.

**`role`, across the whole book.** Each character gets one of:

- `protagonist`: the point of view, or the person whose goal drives the book;
- `deuteragonist`: one or two, the closest to the protagonist;
- `antagonist`: whoever opposes the central goal;
- `supporting`: appears in several chapters and changes the plot;
- `minor`: appears little;
- `mentioned`: is only mentioned.

**`stages[].importance`, per chapter.**

| Level | When |
|---|---|
| `central` | The chapter revolves around the person. |
| `major` | Leads at least one scene. |
| `supporting` | Is present and acts. |
| `background` | Is present without acting, or is mentioned in a way that matters. |

If the person doesn't appear in the chapter, don't write the stage.

**Relations.**

- Kinship goes from older to younger (`parent`, `grandparent`); `spouse` and `sibling` use `directed: false`.
- What someone feels about another, without a clear label, becomes `opinion` with `directed: true`.
- Clear labels use the type: `friend`, `romance`, `mentor`, `rival`, `enemy`, `ally` or `work`.

Weights:

| Weight | Meaning |
|---|---|
| ±90 | The center of the person's life. |
| ±60 | Strong and declared. |
| ±30 | Clear. |
| ±10 | Slight. |

When the feeling changes midway through the book, the old relation gets `until` and the new one gets `since`. The `note` explains it in one sentence, in your own words.

**Scenes.** A scene is one continuous place and time: if the place changes or time jumps, it's another scene. Each scene has:

- a screenplay-style `heading` (`INT. DURSLEYS' KITCHEN - MORNING`);
- a short `title`;
- a `summary` of 1 to 3 sentences and an `outcome`, what changes afterwards;
- `present`, who is physically there, and `mentioned`;
- **one `beat` per present character who does something**: one sentence about what *that* person does or feels. Joining someone's beats chapter by chapter gives their journey;
- `effects`, when the scene changes a relation (`delta` from −30 to +30).

Use `day` and `time` only when the text says. An ordinary chapter has 2 to 8 scenes.

**Screenplays (Celtx, Final Draft, Fountain).** Each `INT.`/`EXT.` heading is a scene, and the heading goes whole into `heading`, as written in the screenplay. The uppercase names above the lines are the characters, and `(CONT'D)` does not start a new scene. A short screenplay with no chapters is split into acts at the plot's turning points (2 to 5 chapters); it doesn't need `split-chapters.mjs` or parts, and the file can be written directly. Characters who die get `status: "dead"` and a `timeline` event with `changes: [{"field": "status", "value": "dead"}]` in the chapter of their death, so character sheets show them alive before that.

**`timeline`.** Record only changes of state: someone dies, moves, gets a position, finds out who they are. Use `changes`, such as `[{"field": "status", "value": "dead"}]`.

**Faithfulness.** Record only what the text supports. An inference carries "(inferred)" in the `note`. Don't bring in what happens in sequels, films or adaptations unless the person asks. The file describes **this** text.

**Expected size.** A 300-page novel gives:

- 40 to 120 characters;
- 200 to 600 relations;
- 80 to 250 scenes.

Don't pad the file: an extra in one scene stays `minor`, with a `summary` and nothing else.

## Rights

If the work isn't the person's own (a published book, such as *Harry Potter and the Philosopher's Stone*), the file is an **analysis**:

- Summaries, bios, beats and notes are always written in your own words.
- Never copy passages. A quotation, if it's essential as evidence, is at most 15 words and goes in `evidence.note`, in quotation marks. Even then, keep it rare.
- Don't transcribe the book's lines into `dialogues`.
- Names, places and plot facts can go in: they are what the file describes.

If the text is the person's own, you can transcribe the lines and build `dialogues` from them when they ask.

## Updating an existing file

For new chapters of a story that already has a `.zbu`:

1. Use the existing file as the id registry.
2. Extract only the new chapters into `parts/`.
3. Run `merge.mjs updated.zbu existing.zbu parts/*.json`: the existing file goes in as the first part.
4. Consolidate and validate again.
