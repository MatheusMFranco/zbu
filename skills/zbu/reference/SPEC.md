# Zone of Base Universe 1.0

A JSON file that describes a whole story: who the characters are, which groups they belong to (the **constellations**), how they connect to each other, what happens in each chapter (the **master scenes**) and, when there are any, a game's branching conversations.

The format is not an API. It is a file that any program reads: a website, Unity, Godot, Unreal, an iOS or Android app. The `zbu` skill extracts one of these files from any book, screenplay or text.

- Schema: [`zbu.schema.json`](zbu.schema.json) (JSON Schema 2020-12)
- Dependency-free validator: [`validate.mjs`](../scripts/validate.mjs)
- Merges partial files: [`merge.mjs`](../scripts/merge.mjs)
- Small example: [`example.zbu`](example.zbu)
- Extension: **`.zbu`**. Inside it is plain UTF-8 JSON, nothing more: any JSON reader opens the file, only the extension changes.
- MIME type: `application/json` (or `application/vnd.zbu+json`, for those who want to tell it apart).

## Design rules

1. **Only lists of objects, never maps with dynamic keys.** `"characters": [{ "id": "ines", ... }]`, never `"characters": { "ines": {...} }`. This way the file fits fixed classes in C#, GDScript, Swift or Kotlin, including Unity's `JsonUtility`, which can't read dictionaries.
2. **Everything links by `id`.** Ids are lowercase, with digits, `_` or `-` (`harry_potter`, `c1_offer`). An id doesn't change between versions or languages.
3. **The main text is in a single language** (`meta.language`). Dialogues carry their own `lang`, so one file can hold the same conversation in seven languages.
4. **Anything specific to one engine goes in `ext`**, under a name: `"ext": { "mygame": {...}, "unity": {...} }`. Readers that don't know the name ignore it. Outside `ext`, an unknown field is an error, which catches typos.
5. **Almost everything is optional.** The minimum is `format`, `version`, `meta` (`id`, `title`, `language`) and `characters` (`id`, `name`). The rest appears as the story needs it.

## The document

| Field | What it is |
|---|---|
| `format` | Always `"zbu"`. |
| `version` | `"1.0.0"`. 1.x versions only add optional fields. |
| `meta` | Id, title, language, summary, authors and the source (`source.kind`: `original`, `book`, `screenplay`, `game`...). |
| `world` | Name of the world, region, era, summary and `rules` (the rules of the world, one per sentence). |
| `groups` | The constellations: families, houses, factions, neighborhoods, teams. Each can have a `color` and a `parent`. |
| `places` | Places as a tree (`parent`): region › city › building › room. A place can belong to a group. |
| `characters` | The character sheets. |
| `relations` | The lines of the constellations. |
| `chapters` | Chapters in order (`n`). |
| `scenes` | Master scenes. |
| `dialogues` | Branching conversations. |
| `ext` | Data specific to an engine or project. |

## Character sheet

- **Who they are:** `name`, `aliases` (nicknames, titles, what others call them), `kind` (`person`, `creature`, `ghost`, `spirit`, `animal`, `machine`...), `gender`, `pronouns`.
- **Role in the story:** `role`, one of:
  - `protagonist`;
  - `deuteragonist`, the second most important;
  - `antagonist`;
  - `supporting`, the main cast;
  - `minor`, someone who appears little;
  - `mentioned`, someone who is only mentioned.
- **Life:**
  - `status`: `alive`, `dead`, `undead`, `missing` or `unknown`;
  - `born` and `died`, in years;
  - `age`, when the story gives no years;
  - `causeOfDeath`.
- **Where and with whom:** `groups` (group ids), `home` (a place id), `occupation`.
- **Text:** `summary` (one sentence), `bio` (a few paragraphs), `appearance`.
- **Personality:**
  - `traits`, `values` and `fears`;
  - `want`, what they pursue;
  - `need`, what they need without knowing it;
  - `flaw`;
  - `archetype`, `alignment` and `temperament`.
- **Tastes and resources:** `likes`, `dislikes`, `skills` (name and level from 0 to 5), `items`.
- **Per chapter:** `stages` holds the importance (`central`, `major`, `supporting`, `background`, `absent`) and a note. `timeline` holds the events, with `changes`: the sheet fields that change from then on.
- **For games:** `playable`, `romanceable`, `color`.
- **Trail:** `evidence`, where the information came from (chapter, page, short note).

## Relations

Each relation has `from`, `to` and `type`:

| `type` | Use | Default weight if `weight` is missing |
|---|---|---|
| `kin` | Kinship. `subtype`: `parent`, `grandparent`, `sibling`, `spouse`, `cousin`, `uncle`, `guardian`, `in-law`... | — |
| `romance` | Love, passion, dating, an ex (`subtype: "ex"`). | +80 |
| `friend` | Friendship. | +60 |
| `ally`, `mentor` | Alliance; master and apprentice (`from` teaches `to`). | +50 |
| `work` | Boss, colleague, client (`subtype` says which). | +20 |
| `rival` | Competition without hatred. | −50 |
| `enemy` | Enmity. | −80 |
| `opinion` | What `from` thinks of `to`, without a label. Always one-sided. | — |

- **Direction:**
  - `"directed": true` means only `from` feels it.
  - `false` means it is mutual.
  - In kinship, the line goes from older to younger: `{ "from": "tomas", "to": "ines", "type": "kin", "subtype": "parent" }` means Tomás is Inês's father.
- **`weight`:** goes from −100 to 100.
  - ±90: the center of the person's life.
  - ±60: strong.
  - ±30: clear, but not decisive.
  - ±10: slight.
- **`axes`:** optional, when a single number isn't enough. It has `affinity`, `trust`, `respect`, `romance` and `resentment`.
- **Time:** `since` and `until` say in which chapter the relation starts and ends. A friendship that turns into hatred becomes two relations, the second with `since`.

## Master scenes

A scene is a continuous stretch in one place and one time. If the place changes or time jumps, it's another scene.

- `chapter` and `order`: the order within the chapter. Optionally, `day` and `time` (HH:MM).
- `heading`: the screenplay heading, such as `INT. GREAT HALL - NIGHT`.
- `place`: the id of a place.
- `title`, `summary` (what happens) and `outcome` (what changes afterwards).
- `present` (who is in the scene) and `mentioned` (who is mentioned).
- `beats`: one line per character present, saying what **that character** does or feels in the scene. Joining someone's beats, chapter by chapter, gives that character's journey.
- `effects`: changes to relations (`from`, `to`, `delta`). `flags` are free markers for the game (`"found_the_letter"`).
- `status`: `canon`, `optional`, `branch` or `deleted`. `interactive` is `true` when the scene is playable.

## Dialogues

A conversation is a graph of nodes; it starts at `start`.

```text
node: speaker + text
 ├─ next ............... goes straight to another node
 ├─ end: true .......... the conversation ends
 └─ choices[] .......... the player chooses
      └─ outcomes[] .... good / bad / neutral result: a reply (text), the next node (next) and a change in the relation (delta)
```

- **Picking the result is up to the engine.** One game can decide by the tone (`tag`) and the character's mood, another can roll dice or always use `good`.
- **Alternative nodes:** a node with `when` only shows under the stated condition (`"when": "crime"`). The engine decides.
- **Empty `text`** on a node means the character says nothing and the choices show right away.
- **Who replies:** an outcome's `text` is spoken by whoever spoke the node that holds the choice. If someone else replies, the outcome has an empty `text` and leads to a node of that person. An outcome with empty `text` goes straight to `next`.
- **Adapting a screenplay:** the first choice of each node can be the original line and follow the screenplay; the others open branches that end or return to a line of the screenplay.
- **Placeholders:** game text can have placeholders such as `{victim}`. The engine swaps them, and `ext` says which exist.

## Reading it in each engine

The same file, with no conversion:

**JavaScript / TypeScript (website, Electron, React Native)**
```js
const story = await (await fetch('story.zbu')).json();
const byId = new Map(story.characters.map((c) => [c.id, c]));
const linesOf = (id) => story.relations.filter((r) => r.from === id || r.to === id);
```

**Unity (C#)**: the classes mirror the schema; `JsonUtility` works because there are no dictionaries. To read `ext`, use Newtonsoft.
```csharp
[Serializable] public class Story { public string format; public string version; public Meta meta; public Character[] characters; public Relation[] relations; public Scene[] scenes; public Dialogue[] dialogues; }
[Serializable] public class Character { public string id; public string name; public string[] aliases; public string role; public string[] groups; public string bio; }
[Serializable] public class Relation { public string from; public string to; public string type; public string subtype; public bool directed; public int weight; }
var story = JsonUtility.FromJson<Story>(File.ReadAllText(path));
```
Unity only turns files with known extensions into `TextAsset`. Put the `.zbu` in `StreamingAssets` and read it with `File.ReadAllText`, or register a `ScriptedImporter` for the `zbu` extension.

**Godot (GDScript)**
```gdscript
var story = JSON.parse_string(FileAccess.get_file_as_string("res://story.zbu"))
for c in story.characters: print(c.name)
```
In the project export, add `*.zbu` to **Filters to export non-resource files** so the file ships with it.

**Unreal (C++)**: create `USTRUCT`s with the same field names and use `FJsonObjectConverter::JsonObjectStringToUStruct`. Arrays of structs work directly.

**iOS (Swift)**: `struct Story: Codable { let format: String; let characters: [Character]; let relations: [Relation]? }`, then `JSONDecoder().decode(Story.self, from: data)`.

**Android (Kotlin)**: `@Serializable data class Story(val format: String, val characters: List<Character>, val relations: List<Relation> = emptyList())`, then `Json { ignoreUnknownKeys = true }.decodeFromString<Story>(text)`.

## Tools

```sh
node scripts/validate.mjs story.zbu
```
Checks the schema and the references: repeated ids, a relation to someone who doesn't exist, a scene in a place that doesn't exist, a dialogue that jumps to a node that doesn't exist. Exits with code 1 if there is an error.

```sh
node scripts/merge.mjs story.zbu ch01.json ch02.json --aliases aliases.json
```
Joins parts extracted chapter by chapter and replaces aliases with a single id.

```sh
node scripts/split-chapters.mjs book.txt chapters/
```
Splits the book's text into chapters.
