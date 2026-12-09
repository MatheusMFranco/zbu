# zbu

Uma skill do Claude que lê uma história (livro, roteiro, PDF ou texto) e devolve um arquivo **`.zbu`**: um JSON com os personagens, os grupos a que eles pertencem, as relações entre eles, os lugares, os capítulos e as cenas.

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

A skill está em [`skills/zbu/`](skills/zbu/). Os scripts precisam de Node.js 18 ou mais novo.

- **Claude Code, em todos os projetos:** copie a pasta para `~/.claude/skills/zbu/`.
- **Claude Code, num projeto só:** copie a pasta para `.claude/skills/zbu/` dentro do projeto.
- **claude.ai ou app do Claude:** compacte a pasta `zbu` em `.zip` e envie em Configurações → Capacidades → Skills.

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
