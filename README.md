# Zone of Base Universe

An AI skill that reads a story (a book, screenplay, PDF or text) and returns a **`.zbu`** file: a JSON with the characters, the groups they belong to, the relations between them, the places, the chapters and the scenes.

The skill follows the open [Agent Skills](https://agentskills.io) standard: a folder with a `SKILL.md`, scripts and references. It works with Claude, Codex, Gemini CLI and any agent that reads that standard.

The `.zbu` file follows the **Zone of Base Universe** format, an open format. Any program that reads JSON opens the file: a website, Unity, Godot, Unreal, an iOS or Android app.

## What the skill does

You send the story and ask for the character sheets, the character tree or "the zbu file". The skill:

1. **Extracts the text** from the PDF, `.docx`, `.epub`, `.txt` or pasted text. If the PDF is scanned, it runs OCR.
2. **Splits it into chapters**, or into sequences, for a screenplay.
3. **Takes a census** of the characters and merges each one's aliases into a single id.
4. **Extracts chapter by chapter:** who appears, where, what each character does in each scene, and how the relations change.
5. **Merges the parts** into a single file (`scripts/merge.mjs`).
6. **Consolidates:** writes each character's bio, personality, appearance and role; the summary of the work; the rules of the world; the group colors.
7. **Validates** the file against the schema and checks the references (`scripts/validate.mjs`). Then it reports the path, the numbers and what is uncertain.

The final file holds:

| Part | What's in it |
|---|---|
| `meta` | Title, language, summary and where the story came from. |
| `world` | Era, place and the rules of the world. |
| `groups` | The constellations: families, houses, factions, teams, species. |
| `places` | The places, as a tree, from largest to smallest. |
| `characters` | Full character sheets: role, bio, personality, appearance, skills, timeline and importance in each chapter. |
| `relations` | Kinship, romance, friendship, mentorship, rivalry, enmity and opinions, each with a weight from −100 to 100. |
| `chapters` and `scenes` | Each chapter's summary and its master scenes, with what each character does and how it changes the relations. |
| `dialogues` | Optional: branching conversations with choices, for games. |

The skill writes the file in the language you use with it, unless you ask for another.

**Copyright:** if the work belongs to someone else, the skill writes an analysis in its own words and doesn't copy dialogue or passages. It only transcribes lines when the text belongs to the person asking.

## Install

The skill is the [`skills/zbu/`](skills/zbu/) folder. Copy the whole folder, not just `SKILL.md`, because the scripts and references sit next to it. The scripts need Node.js 18 or newer.

| Where | For you, in every project | In a single project |
|---|---|---|
| Claude Code | `~/.claude/skills/zbu/` | `.claude/skills/zbu/` |
| Codex | `~/.agents/skills/zbu/` (older versions: `~/.codex/skills/zbu/`) | `.agents/skills/zbu/` |
| Gemini CLI | `~/.gemini/skills/zbu/` or `~/.agents/skills/zbu/` | `.gemini/skills/zbu/` or `.agents/skills/zbu/` |
| Other agents with Agent Skills | `~/.agents/skills/zbu/` | `.agents/skills/zbu/` |

Restart the agent after copying.

- **claude.ai or the Claude app:** zip the `zbu` folder and upload it in Settings → Capabilities → Skills.
- **Gemini CLI, from the terminal:** `gemini skills install <folder or zip>` installs from a local folder or a zipped file.
- **AIs without skill support** (ChatGPT, Gemini or another chat): attach `SKILL.md`, `reference/SPEC.md` and `reference/zbu.schema.json` and ask it to follow `SKILL.md`. Without an environment that runs code, the AI can't run the scripts. Validate the result afterwards, on your machine, with `validate.mjs`.

Then just ask, for example: *"Extract the zbu from this book"*, with the PDF attached.

## The format

- Specification: [`skills/zbu/reference/SPEC.md`](skills/zbu/reference/SPEC.md)
- JSON Schema: [`skills/zbu/reference/zbu.schema.json`](skills/zbu/reference/zbu.schema.json)
- Example: [`skills/zbu/reference/example.zbu`](skills/zbu/reference/example.zbu)

To validate a file:

```sh
node skills/zbu/scripts/validate.mjs story.zbu
```

## License

- **The format** (specification, schema and example) is in the public domain, under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Anyone can read, write, implement and extend `.zbu` in any program, open or closed, without asking permission or giving credit, just like JSON.
- **The skill and the scripts** are under the [MIT](LICENSE) license.

The full text is in [`LICENSE`](LICENSE).
