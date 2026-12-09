# zbu

Uma skill de IA que lê uma história (livro, roteiro, PDF ou texto) e devolve um arquivo **`.zbu`**: um JSON com os personagens, os grupos a que eles pertencem, as relações entre eles, os lugares, os capítulos e as cenas.

A skill segue o padrão aberto [Agent Skills](https://agentskills.io): uma pasta com um `SKILL.md`, scripts e referências. Funciona no Claude, no Codex, no Gemini CLI e em qualquer agente que leia esse padrão.

O `.zbu` segue o **Constela Story Format**, um formato aberto. Qualquer programa que lê JSON abre o arquivo: um site, Unity, Godot, Unreal, um app iOS ou Android.

## O que a skill faz

Você envia a história e pede as fichas, a árvore de personagens ou "o arquivo zbu". A skill:

1. **Tira o texto** do PDF, `.docx`, `.epub`, `.txt` ou do que foi colado. Se o PDF for escaneado, faz OCR.
2. **Divide em capítulos**, ou em sequências, quando é um roteiro.
3. **Faz o censo** dos personagens e junta os apelidos de cada um num id só.
4. **Extrai capítulo por capítulo:** quem aparece, onde, o que cada personagem faz em cada cena, e como as relações mudam.
5. **Junta as partes** num arquivo só (`scripts/merge.mjs`).
6. **Consolida:** escreve bio, personalidade, aparência e papel de cada personagem; o resumo da obra; as regras do mundo; as cores dos grupos.
7. **Valida** o arquivo contra o schema e confere as referências (`scripts/validate.mjs`). Depois informa o caminho, os números e o que ficou incerto.

O arquivo final traz:

| Parte | O que tem |
|---|---|
| `meta` | Título, idioma, resumo e de onde a história veio. |
| `world` | Época, lugar e as regras do mundo. |
| `groups` | As constelações: famílias, casas, facções, equipes, espécies. |
| `places` | Os lugares, em árvore, do maior ao menor. |
| `characters` | Fichas completas: papel, bio, personalidade, aparência, habilidades, linha do tempo e importância em cada capítulo. |
| `relations` | Parentesco, romance, amizade, mentoria, rivalidade, inimizade e opiniões, cada uma com um peso de −100 a 100. |
| `chapters` e `scenes` | O resumo de cada capítulo e as cenas mestras, com o que cada personagem faz e como isso muda as relações. |
| `dialogues` | Opcional: conversas ramificadas com escolhas, para jogos. |

**Direitos autorais:** se a obra é de terceiros, a skill escreve uma análise com as próprias palavras e não copia diálogos nem trechos. Ela só transcreve falas quando o texto é de quem pediu.

## Instalar

A skill é a pasta [`skills/zbu/`](skills/zbu/). Copie a pasta inteira, não só o `SKILL.md`, porque os scripts e as referências ficam ao lado dele. Os scripts precisam de Node.js 18 ou mais novo.

| Onde | Para você, em todos os projetos | Só num projeto |
|---|---|---|
| Claude Code | `~/.claude/skills/zbu/` | `.claude/skills/zbu/` |
| Codex | `~/.agents/skills/zbu/` (versões antigas: `~/.codex/skills/zbu/`) | `.agents/skills/zbu/` |
| Gemini CLI | `~/.gemini/skills/zbu/` ou `~/.agents/skills/zbu/` | `.gemini/skills/zbu/` ou `.agents/skills/zbu/` |
| Outros agentes com Agent Skills | `~/.agents/skills/zbu/` | `.agents/skills/zbu/` |

Reinicie o agente depois de copiar.

- **claude.ai ou app do Claude:** compacte a pasta `zbu` em `.zip` e envie em Configurações → Capacidades → Skills.
- **Gemini CLI, pelo terminal:** `gemini skills install <pasta ou zip>` instala a partir de uma pasta local ou de um arquivo compactado.
- **IAs sem suporte a skills** (ChatGPT, Gemini ou outro chat): anexe o `SKILL.md`, o `reference/SPEC.md` e o `reference/constela.schema.json` e peça para seguir o `SKILL.md`. Sem um ambiente que rode código, a IA não executa os scripts. Valide o resultado depois, na sua máquina, com `validate.mjs`.

Depois é só pedir, por exemplo: *"Extraia o zbu deste livro"*, anexando o PDF.

## O formato

- Especificação: [`skills/zbu/reference/SPEC.md`](skills/zbu/reference/SPEC.md)
- JSON Schema: [`skills/zbu/reference/constela.schema.json`](skills/zbu/reference/constela.schema.json)
- Exemplo: [`skills/zbu/reference/example.zbu`](skills/zbu/reference/example.zbu)

Para validar um arquivo:

```sh
node skills/zbu/scripts/validate.mjs historia.zbu
```

## Licença

- **O formato** (especificação, schema e exemplo) está em domínio público, sob [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Qualquer pessoa pode ler, gravar, implementar e estender o `.zbu` em qualquer programa, aberto ou fechado, sem pedir permissão e sem dar crédito, como acontece com o JSON.
- **A skill e os scripts** estão sob a licença [MIT](LICENSE).

O texto completo está em [`LICENSE`](LICENSE).
