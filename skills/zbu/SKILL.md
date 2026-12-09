---
name: zbu
description: Extrai de um livro, roteiro, PDF ou texto de história um arquivo no Constela Story Format (.zbu, um JSON em UTF-8). O arquivo traz fichas de personagens, constelações (grupos, famílias, facções e as relações entre personagens), lugares, capítulos e cenas mestras com o que cada personagem faz em cada cena. Fica pronto para frontends de fichas e constelações e para motores de jogo (Unity, Godot, Unreal, web, iOS, Android). Use quando a pessoa enviar uma história (PDF, .txt, .md, .docx, .epub ou texto colado) e pedir personagens, relações, árvore ou constelação de personagens, fichas, master scenes, cenas por personagem ou "o arquivo constela/JSON" da história. Também serve para atualizar um .zbu existente com capítulos novos.
---

# História → Constela

Você recebe uma história e entrega **um arquivo `.zbu` válido**. O formato está em `reference/SPEC.md` e `reference/constela.schema.json`; leia o SPEC antes da primeira extração da conversa. Um exemplo pequeno e completo está em `reference/example.zbu`.

Os scripts em `scripts/` só precisam de Node 18 ou mais novo:

- `split-chapters.mjs` divide o livro em capítulos.
- `merge.mjs` junta as partes e resolve apelidos.
- `validate.mjs` confere o schema e as referências.

Rode-os a partir da pasta desta skill ou passe o caminho completo.

## O que o arquivo precisa ter

| Parte | Conteúdo |
|---|---|
| `meta` | `id` (slug do título), `title`, `language` (o idioma em que você escreve os resumos), `source` (`kind`, título, autor, ano). |
| `world` | Nome, época e `rules`: as regras do mundo, uma por frase (magia, tecnologia, sociedade). |
| `groups` | As constelações: famílias, casas, escolas, facções, equipes, espécies. Dê uma `color` diferente a cada uma. |
| `places` | Lugares em árvore (`parent`), dos grandes aos pequenos. Só os que têm cena ou importam para alguém. |
| `characters` | Todos os personagens com nome que **fazem** algo, mais os citados que importam para a trama. |
| `relations` | Parentesco, romance, amizade, mentoria, rivalidade, inimizade e opiniões, sempre com base no texto. |
| `chapters` | Um por capítulo do livro, com `summary` e `focus`. |
| `scenes` | As cenas mestras de cada capítulo, com `beats` por personagem presente. |

Os diálogos (`dialogues`) ficam de fora, salvo quando a pessoa pedir e o texto for dela (veja **Direitos**).

## Passo a passo

Crie uma pasta de trabalho (`constela-work/<id>/`) e escreva tudo em arquivos, nunca no chat: um romance dá um JSON de centenas de KB.

### 1. Texto

- **PDF:** use o que o seu ambiente oferecer: uma ferramenta ou skill de PDF, `pdftotext -layout` ou `pypdf` em Python. Se o PDF for escaneado e o texto sair vazio, faça OCR (`ocrmypdf`, Tesseract ou o OCR do sistema operacional).
- **.docx e .epub:** converta para texto.
- **Texto colado:** salve como está.

Salve em `source.txt` e confira se acentos e quebras de parágrafo sobreviveram.

### 2. Capítulos

```powershell
node scripts/split-chapters.mjs constela-work/<id>/source.txt constela-work/<id>/caps
```

Leia `caps/index.json`. Se a divisão saiu errada (um capítulo com 30 mil palavras, ou 200 capítulos de 50), ajuste com `--words` ou corte à mão. O id de cada capítulo é o do índice (`c01`, `c02`, ...).

### 3. Censo

Percorra o livro inteiro uma vez, depressa, e monte três listas, guardadas em `registry.json`:

- **personagens:** id, nome canônico e todos os apelidos;
- **grupos;**
- **lugares.**

Isto fixa os ids **antes** de extrair, para que "Harry", "Potter", "o menino" e "Mr. H. Potter" virem todos `harry_potter`. Os apelidos vão também para `aliases.json`, no formato `{"aliases":[{"from":"o_menino","to":"harry_potter"}]}`, que o merge usa para consertar ids que escaparem.

### 4. Um capítulo por vez

Para cada `caps/cNN.txt`, escreva `parts/cNN.json`, um Constela **parcial** e válido. Ele traz:

- o `chapter` (`id`, `n`, `title`, `summary` de 2 a 4 frases, `focus`, `places`);
- as `scenes` do capítulo (regras abaixo);
- os personagens, grupos e lugares **novos** no capítulo. Dos que já existem, só os campos que o capítulo revela;
- `stages` com a importância de cada personagem presente neste capítulo;
- `timeline` para o que muda a vida de alguém: morte, mudança, novo cargo, revelação;
- as `relations` que o capítulo mostra, com `since: "cNN"` quando a relação começa ali e `evidence: [{chapter, note}]`.

Depois de cada parte, rode `node scripts/validate.mjs parts/cNN.json reference/constela.schema.json` e conserte os erros. Nas partes, os avisos de referência a capítulos ou lugares de outras partes são esperados.

Em livros longos, trabalhe em lotes de 3 a 5 capítulos. Se puder usar subagentes, mande um capítulo para cada um, com o `registry.json` e estas regras.

### 5. Juntar

```powershell
node scripts/merge.mjs constela-work/<id>/<id>.zbu constela-work/<id>/parts/*.json --aliases constela-work/<id>/aliases.json
```

### 6. Consolidar

Com o livro inteiro em vista:

- Escreva para cada personagem `summary`, `bio`, `personality` e `appearance`, e defina o `role` (rubricas abaixo). A bio cobre o livro todo e é escrita com as suas palavras.
- Revise os pesos das relações: o último capítulo em que a relação aparece manda.
- Quem ficou sem nenhuma relação ganha pelo menos uma, se o texto permitir. Se não permitir, provavelmente é `mentioned`.
- Preencha `meta`, `world` e as cores dos grupos.

### 7. Validar e entregar

```powershell
node scripts/validate.mjs constela-work/<id>/<id>.zbu reference/constela.schema.json
```

Repita até sair `OK` e leia os avisos. Depois entregue:

- o caminho do arquivo;
- os números (personagens, grupos, relações, capítulos, cenas);
- o que ficou de fora ou é incerto;
- como abrir. Para motores e frontends, aponte a seção "Ler em cada motor" do SPEC.

## Rubricas

**Ids.** Use ASCII em snake_case do nome mais completo: `harry_potter`, `minerva_mcgonagall`, `hogwarts`, `hogwarts_great_hall`. Cenas são `cNN_sMM` e capítulos `cNN`. Um id não muda depois do censo.

**Quem entra.** Todo personagem com nome que age ou fala. Animais e criaturas que agem também entram (`kind: "animal"` ou `"creature"`). Quem só é citado entra quando importa para a trama ou para a árvore familiar (`role: "mentioned"`). Use `kind: "collective"` só quando o texto trata um grupo como um único ator, como "a multidão" ou "os guardas". Prefira sempre os indivíduos.

**`role`, pelo livro inteiro.** Cada personagem recebe um destes:

- `protagonist`: o ponto de vista ou a pessoa cuja meta move o livro;
- `deuteragonist`: um ou dois, os mais próximos do protagonista;
- `antagonist`: quem se opõe à meta central;
- `supporting`: aparece em vários capítulos e muda a trama;
- `minor`: aparece pouco;
- `mentioned`: só é citado.

**`stages[].importance`, por capítulo.**

| Nível | Quando |
|---|---|
| `central` | O capítulo gira em torno da pessoa. |
| `major` | Conduz pelo menos uma cena. |
| `supporting` | Está presente e age. |
| `background` | Está presente sem agir, ou é citada de um jeito que pesa. |

Se a pessoa não aparece no capítulo, não escreva o stage.

**Relações.**

- Parentesco vai do mais velho para o mais novo (`parent`, `grandparent`); `spouse` e `sibling` usam `directed: false`.
- O que alguém sente por outro, sem rótulo claro, vira `opinion` com `directed: true`.
- Rótulos claros usam o tipo: `friend`, `romance`, `mentor`, `rival`, `enemy`, `ally` ou `work`.

Pesos:

| Peso | Sentido |
|---|---|
| ±90 | O centro da vida da pessoa. |
| ±60 | Forte e declarado. |
| ±30 | Claro. |
| ±10 | Leve. |

Quando o sentimento muda no meio do livro, a relação antiga ganha `until` e a nova ganha `since`. A `note` explica em uma frase, com as suas palavras.

**Cenas.** Uma cena é um lugar e um tempo contínuos: mudou o lugar ou pulou o tempo, é outra cena. Cada cena traz:

- `heading` no estilo de roteiro (`INT. COZINHA DOS DURSLEY - MANHÃ`);
- `title` curto;
- `summary` em 1 a 3 frases e `outcome`, o que muda depois;
- `present`, quem está fisicamente lá, e `mentioned`;
- **um `beat` por presente que faz algo**: uma frase sobre o que *aquela* pessoa faz ou sente. Juntando os beats de alguém capítulo a capítulo, sai a jornada dela;
- `effects`, quando a cena muda uma relação (`delta` de −30 a +30).

Use `day` e `time` só quando o texto diz. Um capítulo comum tem de 2 a 8 cenas.

**Roteiros (Celtx, Final Draft, Fountain).** Cada cabeçalho `INT.`/`EXT.` é uma cena, e o cabeçalho vai inteiro para `heading`, como está no roteiro. Os nomes em maiúsculas sobre as falas são os personagens, e `(CONT'D)` não cria cena nova. Um roteiro curto, sem capítulos, se divide em atos pelas viradas da trama (2 a 5 capítulos); não precisa de `split-chapters.mjs` nem de partes, e o arquivo pode sair direto. Personagens que morrem ganham `status: "dead"` e um evento na `timeline` com `changes: [{"field": "status", "value": "dead"}]` no capítulo da morte, para que as fichas os mostrem vivos antes disso.

**`timeline`.** Só registre mudanças de estado: morre, muda de casa, ganha um cargo, descobre quem é. Use `changes`, como `[{"field": "status", "value": "dead"}]`.

**Fidelidade.** Registre só o que o texto sustenta. Uma inferência leva "(inferido)" na `note`. Não traga o que acontece em continuações, filmes ou adaptações, a menos que a pessoa peça. O arquivo descreve **este** texto.

**Tamanho esperado.** Um romance de 300 páginas dá:

- de 40 a 120 personagens;
- de 200 a 600 relações;
- de 80 a 250 cenas.

Não encha o arquivo: um figurante de uma cena fica `minor`, com um `summary` e nada mais.

## Direitos

Se a obra não é da pessoa (um livro publicado, como *Harry Potter e a Pedra Filosofal*), o arquivo é uma **análise**:

- Resumos, bios, beats e notas são sempre escritos com as suas palavras.
- Nunca copie trechos. Uma citação, se for indispensável como evidência, tem no máximo 15 palavras e fica em `evidence.note`, entre aspas. Mesmo assim, que seja rara.
- Não transcreva falas do livro para `dialogues`.
- Nomes, lugares e fatos da trama podem entrar: são o que o arquivo descreve.

Se o texto é da própria pessoa, você pode transcrever as falas e montar `dialogues` com elas quando ela pedir.

## Atualizar um arquivo existente

Para capítulos novos de uma história que já tem `.zbu`:

1. Use o arquivo existente como registro de ids.
2. Extraia só os capítulos novos em `parts/`.
3. Rode `merge.mjs existente.zbu parts/*.json`.
4. Consolide e valide de novo.
