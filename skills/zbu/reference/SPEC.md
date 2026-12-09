# Constela Story Format 1.0

Um arquivo JSON que descreve uma história inteira: quem são os personagens, a que grupos pertencem (as **constelações**), como se ligam uns aos outros, o que acontece em cada capítulo (as **cenas mestras**) e, se houver, as conversas ramificadas de um jogo.

O formato não é uma API. É um arquivo que qualquer programa lê: um site, Unity, Godot, Unreal, um app iOS ou Android. A skill `zbu` extrai um arquivo destes de qualquer livro, roteiro ou texto.

- Schema: [`constela.schema.json`](constela.schema.json) (JSON Schema 2020-12)
- Validador sem dependências: [`validate.mjs`](../scripts/validate.mjs)
- Junta arquivos parciais: [`merge.mjs`](../scripts/merge.mjs)
- Exemplo pequeno: [`example.zbu`](example.zbu)
- Extensão: **`.zbu`**. Por dentro é JSON em UTF-8, sem nada a mais: qualquer leitor de JSON abre o arquivo, só a extensão muda.
- Tipo MIME: `application/json` (ou `application/vnd.zbu+json`, para quem quiser distinguir).

## Regras de desenho

1. **Só listas de objetos, nunca mapas com chave dinâmica.** `"characters": [{ "id": "ines", ... }]`, nunca `"characters": { "ines": {...} }`. Assim o arquivo cabe em classes fixas de C#, GDScript, Swift ou Kotlin, inclusive no `JsonUtility` da Unity, que não lê dicionários.
2. **Tudo se liga por `id`.** Ids em minúsculas, com números, `_` ou `-` (`harry_potter`, `c1_oferta`). Um id não muda entre versões nem entre idiomas.
3. **O texto principal fica num idioma só** (`meta.language`). Os diálogos trazem o próprio `lang`, então um arquivo pode ter a mesma conversa em sete idiomas.
4. **O que é só de um motor fica em `ext`**, sob um nome: `"ext": { "betaville": {...}, "unity": {...} }`. Quem não conhece o nome ignora. Fora de `ext`, campo desconhecido é erro, o que pega erros de digitação.
5. **Quase tudo é opcional.** O mínimo é `format`, `version`, `meta` (`id`, `title`, `language`) e `characters` (`id`, `name`). O resto aparece conforme a história tem.

## O documento

| Campo | O que é |
|---|---|
| `format` | Sempre `"constela"`. |
| `version` | `"1.0.0"`. Versões 1.x só acrescentam campos opcionais. |
| `meta` | Id, título, idioma, resumo, autores e a fonte (`source.kind`: `original`, `book`, `screenplay`, `game`...). |
| `world` | Nome do mundo, região, época, resumo e `rules` (as regras do mundo, uma por frase). |
| `groups` | As constelações: famílias, casas, facções, bairros, equipes. Cada uma pode ter `color` e `parent`. |
| `places` | Lugares em árvore (`parent`): região › cidade › prédio › sala. Um lugar pode pertencer a um grupo. |
| `characters` | As fichas. |
| `relations` | As linhas das constelações. |
| `chapters` | Capítulos em ordem (`n`). |
| `scenes` | Cenas mestras. |
| `dialogues` | Conversas ramificadas. |
| `ext` | Dados próprios de um motor ou projeto. |

## Ficha de personagem

- **Quem é:** `name`, `aliases` (apelidos, títulos, como os outros chamam), `kind` (`person`, `creature`, `ghost`, `spirit`, `animal`, `machine`...), `gender`, `pronouns`.
- **Papel na história:** `role`, um de:
  - `protagonist`;
  - `deuteragonist`, o segundo mais importante;
  - `antagonist`;
  - `supporting`, o elenco principal;
  - `minor`, quem aparece pouco;
  - `mentioned`, quem só é citado.
- **Vida:**
  - `status`: `alive`, `dead`, `undead`, `missing` ou `unknown`;
  - `born` e `died`, em anos;
  - `age`, quando a história não dá anos;
  - `causeOfDeath`.
- **Onde e com quem:** `groups` (ids de grupos), `home` (id de lugar), `occupation`.
- **Texto:** `summary` (uma frase), `bio` (alguns parágrafos), `appearance`.
- **Personalidade:**
  - `traits`, `values` e `fears`;
  - `want`, o que persegue;
  - `need`, o que precisa sem saber;
  - `flaw`;
  - `archetype`, `alignment` e `temperament`.
- **Gostos e recursos:** `likes`, `dislikes`, `skills` (nome e nível de 0 a 5), `items`.
- **Por capítulo:** `stages` guarda a importância (`central`, `major`, `supporting`, `background`, `absent`) e uma nota. `timeline` guarda os acontecimentos, com `changes`: os campos da ficha que mudam dali em diante.
- **Para jogos:** `playable`, `romanceable`, `color`.
- **Rastro:** `evidence`, de onde a informação saiu (capítulo, página, nota curta).

## Relações

Cada relação tem `from`, `to` e `type`:

| `type` | Uso | Peso padrão se `weight` faltar |
|---|---|---|
| `kin` | Parentesco. `subtype`: `parent`, `grandparent`, `sibling`, `spouse`, `cousin`, `uncle`, `guardian`, `in-law`... | — |
| `romance` | Amor, paixão, namoro, ex (`subtype: "ex"`). | +80 |
| `friend` | Amizade. | +60 |
| `ally`, `mentor` | Aliança; mestre e aprendiz (`from` ensina `to`). | +50 |
| `work` | Chefe, colega, cliente (`subtype` diz qual). | +20 |
| `rival` | Disputa sem ódio. | −50 |
| `enemy` | Inimizade. | −80 |
| `opinion` | O que `from` acha de `to`, sem rótulo. Sempre de um lado só. | — |

- **Direção:**
  - `"directed": true` quer dizer que só `from` sente aquilo.
  - `false` quer dizer que é mútuo.
  - No parentesco, a linha vai do mais velho para o mais novo: `{ "from": "tomas", "to": "ines", "type": "kin", "subtype": "parent" }` quer dizer que Tomás é pai de Inês.
- **`weight`:** vai de −100 a 100.
  - ±90: o centro da vida da pessoa.
  - ±60: forte.
  - ±30: claro, mas não decisivo.
  - ±10: leve.
- **`axes`:** opcional, quando um número só não basta. Tem `affinity`, `trust`, `respect`, `romance` e `resentment`.
- **Tempo:** `since` e `until` dizem em que capítulo a relação começa e termina. Uma amizade que vira ódio fica em duas relações, a segunda com `since`.

## Cenas mestras

Uma cena é um trecho contínuo num lugar e num tempo. Muda o lugar ou pula o tempo, é outra cena.

- `chapter` e `order`: a ordem dentro do capítulo. Opcionalmente, `day` e `time` (HH:MM).
- `heading`: o cabeçalho de roteiro, como `INT. SALÃO PRINCIPAL - NOITE`.
- `place`: o id de um lugar.
- `title`, `summary` (o que acontece) e `outcome` (o que muda depois).
- `present` (quem está na cena) e `mentioned` (quem é citado).
- `beats`: uma linha por personagem presente, dizendo o que **aquele personagem** faz ou sente na cena. Juntando os beats de alguém, capítulo a capítulo, sai a jornada daquele personagem.
- `effects`: mudanças nas relações (`from`, `to`, `delta`). `flags` são marcas livres para o jogo (`"achou_a_carta"`).
- `status`: `canon`, `optional`, `branch` ou `deleted`. `interactive` vale `true` quando a cena é jogável.

## Diálogos

Uma conversa é um grafo de nós; começa em `start`.

```text
nó: speaker + text
 ├─ next ............... vai direto para outro nó
 ├─ end: true .......... a conversa acaba
 └─ choices[] .......... o jogador escolhe
      └─ outcomes[] .... resultado good / bad / neutral: uma resposta (text), o próximo nó (next) e uma mudança na relação (delta)
```

- **Escolher o resultado é com o motor.** Um jogo pode decidir pelo tom (`tag`) e pelo humor do personagem, outro pode rolar dados ou usar sempre `good`.
- **Nós alternativos:** um nó com `when` só aparece na condição dita (`"when": "crime"`). Cabe ao motor decidir.
- **`text` vazio** num nó quer dizer que o personagem não fala nada e as escolhas aparecem direto.
- **Quem responde:** o `text` de um resultado é falado por quem falou o nó onde está a escolha. Se a resposta for de outra pessoa, o resultado fica com `text` vazio e leva a um nó dessa pessoa. Resultado com `text` vazio passa direto para o `next`.
- **Adaptar um roteiro:** a primeira escolha de cada nó pode ser a fala original e seguir o roteiro; as outras abrem ramos que terminam ou voltam a uma fala do roteiro.
- **Placeholders:** textos de jogo podem ter placeholders como `{victim}`. O motor troca, e `ext` diz quais existem.

## Ler em cada motor

O mesmo arquivo, sem conversão:

**JavaScript / TypeScript (site, Electron, React Native)**
```js
const story = await (await fetch('historia.zbu')).json();
const byId = new Map(story.characters.map((c) => [c.id, c]));
const linesOf = (id) => story.relations.filter((r) => r.from === id || r.to === id);
```

**Unity (C#)**: as classes espelham o schema; `JsonUtility` funciona porque não há dicionários. Para ler `ext`, use Newtonsoft.
```csharp
[Serializable] public class Story { public string format; public string version; public Meta meta; public Character[] characters; public Relation[] relations; public Scene[] scenes; public Dialogue[] dialogues; }
[Serializable] public class Character { public string id; public string name; public string[] aliases; public string role; public string[] groups; public string bio; }
[Serializable] public class Relation { public string from; public string to; public string type; public string subtype; public bool directed; public int weight; }
var story = JsonUtility.FromJson<Story>(File.ReadAllText(path));
```
A Unity só vira `TextAsset` arquivos de extensão conhecida. Ponha o `.zbu` em `StreamingAssets` e leia com `File.ReadAllText`, ou registre um `ScriptedImporter` para a extensão `zbu`.

**Godot (GDScript)**
```gdscript
var story = JSON.parse_string(FileAccess.get_file_as_string("res://historia.zbu"))
for c in story.characters: print(c.name)
```
Na exportação do projeto, acrescente `*.zbu` em **Filters to export non-resource files** para o arquivo ir junto.

**Unreal (C++)**: crie `USTRUCT`s com os mesmos nomes de campo e use `FJsonObjectConverter::JsonObjectStringToUStruct`. Arrays de structs funcionam direto.

**iOS (Swift)**: `struct Story: Codable { let format: String; let characters: [Character]; let relations: [Relation]? }`, depois `JSONDecoder().decode(Story.self, from: data)`.

**Android (Kotlin)**: `@Serializable data class Story(val format: String, val characters: List<Character>, val relations: List<Relation> = emptyList())`, depois `Json { ignoreUnknownKeys = true }.decodeFromString<Story>(text)`.

## Ferramentas

```powershell
node scripts/validate.mjs historia.zbu
```
Confere o schema e as referências: ids repetidos, relação para alguém que não existe, cena num lugar inexistente, diálogo que pula para um nó que não existe. Sai com código 1 se houver erro.

```powershell
node scripts/merge.mjs historia.zbu cap01.json cap02.json --aliases apelidos.json
```
Junta partes extraídas capítulo a capítulo e troca apelidos por um id só.

```powershell
node scripts/split-chapters.mjs livro.txt capitulos/
```
Divide o texto do livro em capítulos.
