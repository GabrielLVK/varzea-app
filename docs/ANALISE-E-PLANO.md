# Análise comparativa e plano de migração — `varzea-app` → padrão `desenvmobile`

> Gerado em 22/10/2026, antes de qualquer mudança. Documento histórico: o que
> foi decidido aqui já está implementado.

**Repositórios clonados em `C:\Users\murilo\projetos\dev-mobile\`:**

| Pasta local | Origem | Papel |
|---|---|---|
| `referencia-desenvmobile/` | gitlab.com/marcos.moretto/desenvmobile | **referência** (padrão a seguir) |
| `varzea-app/` | github.com/GabrielLVK/varzea-app | **alvo** (a ser migrado) |

---

## 1. Resumo executivo

O `varzea-app` **não é um app mobile** — é um **site Next.js 16** (App Router, React
Server Components, Tailwind v4, TypeScript, shadcn/base-ui) que *imita* um celular com
um `div max-w-md` centralizado na tela. Ele roda no navegador e não gera APK/IPA.

A referência são **dois projetos React Native** (`MeuAppExpo` e `MeuAppCLI`) que
compartilham exatamente a mesma pasta `src/`, em **JavaScript puro**, organizada em
**Atomic Design**, com **React Navigation** (pilha + abas + drawer), **design tokens**
em `src/theme/`, **camada de serviços** isolada e **comentários didáticos em português**
no topo de cada arquivo.

Não existe "ajuste" incremental possível: **nenhuma linha de JSX do varzea-app roda em
React Native** (`<div>`, `<section>`, `className`, `next/image`, `next/link`, CSS).
A migração é uma **reescrita de UI guiada pelo desenho atual** — a ideia, o conteúdo,
as cores, a hierarquia visual e todas as telas são preservadas; o que muda é a
tecnologia de renderização e a organização dos arquivos.

**Esforço estimado:** 55 micro-tarefas, agrupadas em 12 fases.

---

## 2. Quadro comparativo geral

| Dimensão | Referência (`MeuAppExpo` / `MeuAppCLI`) | `varzea-app` hoje |
|---|---|---|
| Plataforma | React Native 0.86 (Expo 57) / 0.87 (CLI) | Next.js 16.3 (web) |
| Roda em celular | Sim (Expo Go / APK) | Não (só navegador) |
| Linguagem | JavaScript (`.js`) | TypeScript (`.tsx`) |
| Primitivas de UI | `View`, `Text`, `Pressable`, `FlatList` | `div`, `section`, `button`, `ul` |
| Estilos | `StyleSheet.create` + tokens JS | Tailwind v4 + CSS vars `oklch` |
| Navegação | React Navigation (stack/tabs/drawer) | App Router (pastas = rotas) + `<Link>` |
| Organização | `src/` + Atomic Design (5 níveis) | `app/` + `components/{tournament,admin,ui}` |
| Nomes de arquivo | `PascalCase.js` (componentes) | `kebab-case.tsx` |
| Idioma do código | português (`cores`, `carregando`) | inglês (`teams`, `fixtures`) |
| Dados | `src/services/` + `fetch` + `ApiError` | arrays `const` dentro dos componentes |
| Estados de carga/erro | `EstadoCarga`, `ErrorMessage`, retry | inexistentes |
| Validação | `src/utils/validacao.js` (funções puras) | `if (!campo.trim())` dentro do componente |
| Sessão | `expo-secure-store` / `AsyncStorage` + auto-login | nenhuma (login aceita qualquer coisa) |
| Listas longas | `FlatList` virtualizada + `memo` | `.map()` dentro de `<ul>` |
| Gerenciador | npm (`package-lock.json`) | pnpm (`pnpm-lock.yaml`) |
| Node | `.nvmrc` = 22 + `engines` | não declarado |
| Documentação | README detalhado + 6 materiais de aula | README boilerplate do v0 |

---

## 3. Diferenças detalhadas

### 3.1 Plataforma e runtime

- **Ref.:** `index.js` chama `registerRootComponent(App)`; `App.js` contém só a pilha raiz
  com `NavigationContainer`; `app.json` (Expo) define ícone, splash, orientação `portrait`
  e o plugin `expo-secure-store`; `babel.config.js` usa `babel-preset-expo` +
  `react-native-reanimated/plugin`.
- **Varzea:** `app/layout.tsx` com `<html>`/`<body>`, `next/font/google`,
  `@vercel/analytics`, `metadata` e `viewport` do Next. `next.config.mjs` traz
  `typescript.ignoreBuildErrors: true` (erros de tipo escondidos) e `images.unoptimized`.
- **Impacto:** todo o entorno (`next.config.mjs`, `postcss.config.mjs`, `components.json`,
  `pnpm-workspace.yaml`, `tsconfig.json`, `app/globals.css`) é descartável.

### 3.2 Linguagem e extensões

- A referência usa **JS puro**, sem tipos, com um comentário-cabeçalho explicando o papel
  do arquivo na camada (`/** ATOM — Button ... */`).
- O varzea usa **TS** com `type` declarados dentro do próprio componente (`type Row`,
  `type Match`, `type Squad`, `type Player`) — há **três definições diferentes** de
  "jogador" em três arquivos distintos.

### 3.3 Organização de pastas

**Referência:**

```
App.js                  pilha raiz + NavigationContainer
index.js
src/
  components/
    atoms/        Button, Input, Label, TextArea
    molecules/    FormField, ErrorMessage, EstadoCarga, MenuButton,
                  PostCard, ReplyItem, TextAreaField, UserRow
    organisms/    LoginForm, RegisterForm, NewPostForm, ReplyForm,
                  FeedList, UserList, MainMenu
    templates/    CenteredTemplate, ScreenTemplate
  screens/        LoginScreen, RegisterScreen, FeedScreen, ...
  navigation/     AppDrawer, BlogTabs, acoes, opcoes
  services/       api, auth, config, storage, postagem, resposta, usuario
  theme/          index.js (tokens)
  constants/      lista.js
  utils/          validacao.js
```

**Varzea:** não existe `src/`. Existe `app/` (rotas), `components/tournament/` (10 arquivos
de tamanhos muito variados, do botão ao diretório inteiro de times),
`components/admin/` (5 arquivos, cada um uma tela inteira de CRUD), `components/ui/`
(1 botão shadcn que **ninguém importa** — código morto), `lib/` (2 arquivos) e `public/`.

**Não há separação atom/molecule/organism/template.** `teams-directory.tsx` (180 linhas)
mistura busca, lista de times, card expansível e linha de elenco no mesmo arquivo — na
referência isso seriam 1 organism + 4 molecules + 2 atoms.

### 3.4 Navegação

| Referência | Varzea |
|---|---|
| `App.js`: `Stack` raiz (`Login`, `Cadastro`, `Principal`, `Postagem`) | pastas `app/*/page.tsx` |
| `BlogTabs.js`: abas inferiores com `tabBarIcon` | `bottom-nav.tsx` com `<Link>` + `usePathname()` |
| `AppDrawer.js`: menu lateral + "Sair" com `Alert.alert` | não existe |
| `acoes.js`: `voltarAoLogin` com `CommonActions.reset` | `router.push('/admin/login')` |
| `opcoes.js`: header compartilhado (cor primária, tint branco) | header redesenhado à mão em cada página |
| Params de rota (`route.params.titulo`) | props fixas (`status="..."`) repetidas em 5 páginas |

**Problemas de navegação encontrados no varzea-app:**

1. `bottom-nav.tsx` aponta para `/sobre`, **rota que não existe** → 404.
2. `app/times/page.tsx` não renderiza `<NavTabs />` (inconsistente com as outras 4 páginas).
3. `/admin/dashboard` é acessível direto pela URL, **sem nenhuma checagem de sessão**.
4. Os botões "Ver Detalhes", "Ver Súmula", "Notificações" e "Compartilhar Campeonato"
   não fazem nada (`<button type="button">` sem `onClick`).

### 3.5 Componentização (Atomic Design)

A referência define a regra: *"a dependência sempre aponta para baixo: screen → organism →
molecule → atom. Um atom nunca importa uma screen."*

No varzea-app o mesmo padrão visual está **copiado e colado** em vez de extraído:

- a "pílula de escudo redondo com ring" aparece em 6 arquivos, em 4 tamanhos diferentes;
- o cabeçalho verde arredondado aparece em `tournament-header.tsx`,
  `admin/login/page.tsx` e `admin/dashboard/page.tsx` — três implementações independentes;
- a classe de input está em `admin/ui.tsx` como **string** (`inputClass`) e de novo inline
  em `teams-directory.tsx` e `admin/login/page.tsx`;
- `PlayerRankRow`, `TeamHighlight`, `LeaderCard`, `TeamBadge`, `TeamLine`, `MatchCard`,
  `Stepper` e `CardToggle` são componentes reais, mas declarados **dentro** do arquivo do
  organism, sem arquivo próprio — não dá para reutilizar.

### 3.6 Estilização e design tokens

- **Ref.:** `src/theme/index.js` exporta `cores`, `espacamentos` (xs 4 → xl 32), `raios`
  (sm 6, md 12, lg 20) e `tipografia` (titulo 28 → legenda 13). Cada componente faz
  `StyleSheet.create` importando esses tokens. Proibido "número mágico".
- **Varzea:** `app/globals.css` com ~40 CSS vars em `oklch` e 4 temas (`:root`, `.dark`,
  `prefers-color-scheme`, `.theme-emerald-dark` — este último **não é usado em lugar
  nenhum**, foi removido das telas no commit `7295c65`). Valores mágicos espalhados:
  `oklch(0.85 0.13 95)` direto no `stats-leaders.tsx`, `bg-amber-400`, `text-[11px]`,
  `py-3.5`, `gap-3.5`.

**Conversão necessária (aproximada, a refinar na implementação):**

| Token varzea | `oklch` | hex aprox. | Token novo |
|---|---|---|---|
| `--primary` | `0.58 0.13 162` | `#1F9D6B` | `cores.primaria` |
| `--primary-foreground` | `0.99 0.01 160` | `#FBFEFC` | `cores.sobrePrimaria` |
| `--background` | `0.98 0.008 160` | `#F7FBF9` | `cores.fundo` |
| `--card` | `1 0 0` | `#FFFFFF` | `cores.superficie` |
| `--secondary` | `0.95 0.02 160` | `#E9F4EF` | `cores.secundaria` |
| `--accent` | `0.94 0.05 160` | `#DDF1E6` | `cores.destaque` |
| `--accent-foreground` | `0.35 0.09 162` | `#1C4F39` | `cores.sobreDestaque` |
| `--foreground` | `0.21 0.03 165` | `#13251D` | `cores.texto` |
| `--muted-foreground` | `0.52 0.03 162` | `#5F7A6E` | `cores.textoSecundario` |
| `--border` | `0.9 0.015 160` | `#DDE8E3` | `cores.borda` |
| `--destructive` | `0.577 0.245 27` | `#D63B2A` | `cores.perigo` |
| `--radius` 0.625rem | — | 10px | base de `raios` |

Os `rounded-2xl` (18px), `rounded-3xl` (22px) e `rounded-full` do varzea **não cabem** nos
três raios da referência — proponho estender para
`raios = { sm, md, lg, xl, xxl, pill }`, mantendo a mecânica de tokens da referência.

### 3.7 Ícones, imagens e fontes

| | Referência | Varzea |
|---|---|---|
| Ícones | **emoji** em `<Text>` (`📰`, `👥`, `👤`, `⚙️`) | `lucide-react` (SVG web, **não roda em RN**) — 20 ícones |
| Imagens | `assets/` + `require()` | `next/image` + `/public/*.png` (13 arquivos) |
| Fontes | sistema, variando `fontWeight` | `next/font/google`: Geist (sans) + Archivo (display, 600/700/800) |

`lucide-react` e `next/image` **não existem** em React Native. Precisam de substitutos
(ver decisões, §6).

### 3.8 Dados e camada de serviços

- **Ref.:** `services/config.js` (URL por plataforma), `services/api.js` (`apiRequest`,
  classe `ApiError`, timeout com `AbortController`, tratamento de 401 limpando o token,
  mensagens de erro em português por status) e um arquivo por recurso (`postagem.js`,
  `usuario.js`, `resposta.js`, `auth.js`). **Nenhuma tela chama `fetch` direto.**
- **Varzea:** os dados são **literais dentro do componente que os desenha**: `rows` em
  `standings-table.tsx`, `matches` em `matches-list.tsx`, `assists`/`scorers` em
  `stats-leaders.tsx`, `teams`/`timeASquad` em `teams-directory.tsx`, e
  `seedTeams`/`seedPlayers`/`seedFixtures` em `lib/admin.ts`. "Time A" está escrito em
  6 arquivos com 3 formatos diferentes de objeto. Trocar por API real hoje significa
  reescrever 6 componentes.

### 3.9 Formulários e validação

- **Ref.:** `utils/validacao.js` com funções puras (`validarEmail`, `validarSenha`,
  `validarNome`, `validarTexto`, `primeiroErro`, `erroVisivel`); estado `tocados` (o erro
  só aparece depois do blur); `ref` + `forwardRef` para pular ao próximo campo;
  `keyboardType`, `returnKeyType`, `autoComplete`, `textContentType`; botão com
  `carregando`/`desabilitado`.
- **Varzea:** 5 formulários (login admin, equipe, jogador, partida, súmula), todos com
  `if (!x.trim()) setError('...')` dentro do `handleSubmit`, uma única `string` de erro por
  formulário, nenhum feedback por campo, nenhum estado de carregando e nenhum `trim()` no
  valor salvo (`setTeams([...prev, { name }])` grava `"  Time  "` como veio).

### 3.10 Listas e desempenho

- **Ref.:** `FlatList` + `constants/lista.js` (`initialNumToRender`, `windowSize`,
  `removeClippedSubviews`…), `keyExtractor` compartilhado, `renderItem` em `useCallback`,
  molecules de linha com `memo`, `ListEmptyComponent`, `ListHeaderComponent`,
  pull-to-refresh (`refreshing`/`onRefresh`) e `extraData`.
- **Varzea:** `.map()` em tudo. Funciona com 4 times, mas não escala e não é o padrão
  pedido. Estados vazios existem só em 3 lugares (`teams-directory`, `teams-manager`,
  `players-manager`), com markup duplicado.

### 3.11 Carregamento e erro

- **Ref.:** molecule `EstadoCarga` (spinner / faixa de erro / botão "Tentar de novo"),
  molecule `ErrorMessage` e splash "Verificando sessão..." no `LoginScreen`.
- **Varzea:** **nenhum** estado de carregamento ou erro de rede em nenhuma tela (os dados
  são síncronos e locais). Existe apenas `SuccessMessage` no admin.

### 3.12 Autenticação e sessão

- **Ref.:** `auth.js` (`login`, `registrar`, `sessaoAtiva`, `obterSessao`, `logout`),
  `storage.js` (token + usuário em `expo-secure-store` ou `AsyncStorage`), login automático
  ao reabrir o app, `voltarAoLogin` limpando a pilha e confirmação de saída com
  `Alert.alert`.
- **Varzea:** `/admin/login` aceita **qualquer** usuário/senha não-vazios e faz
  `router.push('/admin/dashboard')`. Nada é persistido. "Sair" é um `router.push` de volta.

### 3.13 Convenções de nome e idioma

| | Referência | Varzea |
|---|---|---|
| Arquivo de componente | `PostCard.js` | `next-match-card.tsx` |
| Arquivo de serviço | `postagem.js` | `lib/admin.ts` |
| Export | nomeado (`export function PostCard`) | nomeado + `export default` nas páginas |
| Variáveis | `cores`, `carregando`, `erro`, `tocados` | `teams`, `error`, `success` |
| Props | `titulo`, `descricao`, `onPress`, `variante` | `title`, `label`, `onClick`, `variant` |
| Comentário de topo | sempre (`/** ATOM — Button ... */`) | ausente |

### 3.14 Tooling e documentação

- **Ref.:** `.nvmrc` (22), `engines.node`, `.prettierrc.js`, `.eslintrc.js`,
  `jest.config.js` + `__tests__/App.test.js` (no CLI), README com requisitos / instalação /
  como rodar / contas de teste / tabela de telas / estrutura / problemas comuns,
  **mais 6 materiais de aula** (`interface_layout_atomic.md`,
  `navegacao_pilha_abas_drawer.md`, `formularios_entrada_validacao.md`,
  `listas_renderizacao_desempenho.md`, `consumo_rest_carregamento_erro.md`,
  `componentes_propriedade_estado.md`).
- **Varzea:** README do template v0 ("bootstrapped with v0"), sem `.nvmrc`, sem lint, sem
  teste, `package.json` com `"name": "my-project"` e lockfile pnpm.

### 3.15 Lacunas funcionais a corrigir na migração

1. Rota `/sobre` referenciada mas inexistente → criar `SobreScreen`.
2. `TimesPage` sem as chips de navegação → padronizar.
3. Dashboard admin sem proteção de sessão → guarda via `sessaoAtiva()`.
4. Quatro botões sem ação → ligar a telas ou a um `Alert` (padrão `emConstrucao` da
   referência).
5. `components/ui/button.tsx` nunca é importado → código morto, remover.
6. `.theme-emerald-dark` no CSS sem uso → remover.
7. Os dados do torcedor e os do admin são universos separados (cadastrar equipe no painel
   não muda a tabela do torcedor) → unificar na camada de serviços.

---

## 4. Estrutura de destino proposta

```
varzea-app/
├── App.js                      pilha raiz + NavigationContainer + SafeAreaProvider
├── index.js                    registerRootComponent
├── app.json                    nome, ícone, splash, portrait, plugins
├── babel.config.js
├── .nvmrc                      22
├── .gitignore                  padrão Expo
├── package.json                deps = MeuAppExpo + extras aprovados
├── README.md                   no formato do README da referência
├── assets/                     imagens vindas de public/ + ícone e splash
└── src/
    ├── theme/index.js          cores, espacamentos, raios, tipografia (verde Copa Várzea)
    ├── constants/
    │   ├── lista.js            janela da FlatList (igual à referência)
    │   └── campeonato.js       posições, colunas P/J/V/E/D, filtros
    ├── utils/
    │   ├── validacao.js        funções puras (e-mail, senha, nome, número, placar, data)
    │   └── formato.js          data ISO → dd/mm/aaaa, plural, iniciais do time
    ├── services/
    │   ├── config.js           URL base + flag de dados locais
    │   ├── api.js              apiRequest + ApiError (igual à referência)
    │   ├── storage.js          expo-secure-store (token, sessão e dados do admin)
    │   ├── auth.js             login/logout/sessaoAtiva do organizador
    │   ├── time.js             times + elenco
    │   ├── jogador.js          jogadores
    │   ├── partida.js          partidas, agenda, resultados
    │   ├── estatistica.js      classificação, artilharia, assistências, disciplina
    │   └── mock/dados.js       seeds (hoje espalhados em 6 componentes)
    ├── components/
    │   ├── atoms/              Label, Button, Input, TextArea, Select, Badge,
    │   │                       Avatar, Escudo, Icone
    │   ├── molecules/          FormField, SelectField, ErrorMessage, SuccessMessage,
    │   │                       EstadoCarga, SectionCard, LeaderCard, InfoChip, SearchBar,
    │   │                       TeamBadge, TeamLine, MatchCard, StandingRow,
    │   │                       PlayerRankRow, StatCard, TeamRow, SquadRow,
    │   │                       Stepper, CardToggle, AdminListItem
    │   ├── organisms/          CabecalhoCampeonato, NavChips, ProximaPartida, Destaques,
    │   │                       BannerCompartilhar, ListaPartidas, TabelaClassificacao,
    │   │                       LideresEstatisticas, DiretorioTimes, LoginAdminForm,
    │   │                       FormEquipe, FormJogador, FormPartida, FormSumula,
    │   │                       ListaEquipes, ListaJogadores, ListaPartidasAdmin
    │   └── templates/          TorcedorTemplate, CenteredTemplate, ScreenTemplate,
    │                           ListTemplate
    ├── navigation/
    │   ├── opcoes.js           header compartilhado (verde)
    │   ├── acoes.js            ID_PILHA_RAIZ, voltarAoInicio, voltarAoLoginAdmin
    │   ├── TorcedorTabs.js     abas inferiores: Campeonato | Times | Sobre
    │   ├── CampeonatoStack.js  Início | Tabela | Jogos | Estatísticas (chips no topo)
    │   └── AdminDrawer.js      Equipes | Jogadores | Jogos | Súmula + Sair
    └── screens/
        ├── InicioScreen.js         ← app/page.tsx
        ├── TabelaScreen.js         ← app/tabela/page.tsx
        ├── JogosScreen.js          ← app/jogos/page.tsx
        ├── EstatisticasScreen.js   ← app/estatisticas/page.tsx
        ├── TimesScreen.js          ← app/times/page.tsx
        ├── SobreScreen.js          ← NOVA (rota /sobre quebrada hoje)
        ├── PartidaDetalheScreen.js ← NOVA ("Ver Detalhes" / "Ver Súmula")
        ├── AdminLoginScreen.js     ← app/admin/login/page.tsx
        ├── AdminEquipesScreen.js   ← components/admin/teams-manager.tsx
        ├── AdminJogadoresScreen.js ← components/admin/players-manager.tsx
        ├── AdminJogosScreen.js     ← components/admin/fixtures-manager.tsx
        └── AdminSumulaScreen.js    ← components/admin/sumula-manager.tsx
```

---

## 5. Mapa de-para (arquivo atual → destino)

| Hoje | Vira |
|---|---|
| `app/layout.tsx` | `App.js` + `src/navigation/opcoes.js` |
| `app/page.tsx` | `src/screens/InicioScreen.js` |
| `app/tabela\|jogos\|estatisticas\|times/page.tsx` | screens homônimas |
| `app/admin/login/page.tsx` | `AdminLoginScreen` + `organisms/LoginAdminForm` |
| `app/admin/dashboard/page.tsx` | `navigation/AdminDrawer.js` + 4 screens |
| `app/globals.css` | `src/theme/index.js` |
| `components/tournament/tournament-header.tsx` | `organisms/CabecalhoCampeonato` (+ `atoms/Badge`) |
| `components/tournament/nav-tabs.tsx` | `organisms/NavChips` |
| `components/tournament/bottom-nav.tsx` | `navigation/TorcedorTabs.js` |
| `components/tournament/next-match-card.tsx` | `organisms/ProximaPartida` + `molecules/TeamBadge`, `InfoChip` |
| `components/tournament/quick-stats.tsx` | `organisms/Destaques` + `molecules/StatCard` |
| `components/tournament/share-banner.tsx` | `organisms/BannerCompartilhar` |
| `components/tournament/matches-list.tsx` | `organisms/ListaPartidas` + `molecules/MatchCard`, `TeamLine` |
| `components/tournament/standings-table.tsx` | `organisms/TabelaClassificacao` + `molecules/StandingRow` |
| `components/tournament/stats-leaders.tsx` | `organisms/LideresEstatisticas` + `molecules/PlayerRankRow`, `LeaderCard` |
| `components/tournament/teams-directory.tsx` | `organisms/DiretorioTimes` + `molecules/SearchBar`, `TeamRow`, `SquadRow` |
| `components/admin/ui.tsx` | `molecules/SectionCard`, `SuccessMessage`, `FormField` |
| `components/admin/*-manager.tsx` | `organisms/Form*` + `organisms/Lista*` + screens |
| `components/ui/button.tsx` | **removido** (código morto) → `atoms/Button` |
| `lib/utils.ts` (`cn`) | **removido** (array de estilos do RN resolve) |
| `lib/admin.ts` | `src/services/mock/dados.js` + `src/constants/campeonato.js` |
| `public/*.png` | `assets/` |
| `next.config.mjs`, `postcss.config.mjs`, `components.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `pnpm-lock.yaml` | **removidos** |

---

## 6. Decisões que preciso que você confirme

| # | Decisão | Definição | Por quê |
|---|---|---|---|
| D1 | **Expo ou CLI?** | ✅ **Expo** (espelhar `MeuAppExpo`) | roda no celular por QR code sem JDK/Android Studio (~2 min contra ~1 h de setup); a própria referência diz que o `src/` é idêntico nos dois, então adotar Expo não afasta do padrão |
| D2 | **JS ou TS?** | ✅ **JavaScript puro** | a referência inteira é `.js`; manter TS seria a maior divergência restante |
| D3 | **Ícones** | ✅ `lucide-react-native` + `react-native-svg` | os 20 ícones já usados (`Trophy`, `Users`, `MapPin`…) têm nome idêntico → preserva a interface. Duas dependências que a referência não tem, isoladas em `atoms/Icone.js` |
| D4 | **Fontes** | ✅ `@expo-google-fonts/archivo` + `expo-font` | o "display" Archivo é parte da identidade do app; sem ele os títulos perdem o peso extrabold |
| D5 | **Dados** | `services/` com funções `async` lendo seeds locais | mesma assinatura dos serviços da referência; trocar para `fetch` depois mexe só em `services/` |
| D6 | **Layout do repositório** | app na **raiz** do `varzea-app` | a referência só usa subpastas porque compara dois projetos; aqui há um só |
| D7 | **Materiais de aula (6 `.md`)** | **não** copiar; citar no README | são material do professor, não do app |
| D8 | **Branch** | `feat/migracao-react-native` | não mexer na `main` até você aprovar |

**D1–D4 confirmados por você em 22/10/2026.** D5–D8 seguem como proposta; me avise se
quiser mudar algum.

**Dependências extras sobre a base do `MeuAppExpo`** (consequência de D3 e D4):
`lucide-react-native`, `react-native-svg`, `expo-font`, `@expo-google-fonts/archivo`.

---

## 7. Micro-tarefas

Cada MT é pequena o suficiente para virar **um commit**. Critério de aceite em *itálico*.

### Fase 0 — Preparação

- **MT-01** · Criar branch `feat/migracao-react-native` a partir de `main`.
  *`git status` limpo, branch ativa.*
- **MT-02** · Congelar o inventário visual em `docs/INVENTARIO-TELAS.md`: as 7 telas atuais,
  seus blocos e todos os textos, para conferência depois da migração.
  *Arquivo lista as 7 telas e todos os rótulos de UI.*

### Fase 1 — Scaffolding do app React Native

- **MT-03** · `package.json` novo: nome `varzea-app`, scripts `start/android/ios/web`,
  dependências iguais às do `MeuAppExpo` + `lucide-react-native`, `react-native-svg`,
  `expo-font` e `@expo-google-fonts/archivo`; `engines.node >= 22`.
  *`npm install` conclui sem erro.*
- **MT-04** · Criar `index.js`, `App.js` (esqueleto com `NavigationContainer` + `useFonts`
  do Archivo segurando a splash até carregar), `app.json`, `babel.config.js` e `.nvmrc`.
  *`npx expo start` sobe o Metro e abre uma tela vazia sem erro, com a fonte carregada.*
- **MT-05** · Trocar o `.gitignore` pelo padrão Expo da referência.
  *`node_modules/`, `.expo/`, `/android`, `/ios` ignorados.*
- **MT-06** · Remover o tooling Next: `next.config.mjs`, `postcss.config.mjs`,
  `components.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.json`,
  `app/globals.css`, `lib/utils.ts`, `components/ui/button.tsx`.
  *Nenhum arquivo do Next permanece; nada mais importa `cn`.*
- **MT-07** · Mover `public/*` para `assets/` e gerar ícone/splash a partir de
  `crest-copa.png`.
  *`app.json` aponta para `./assets/icon.png`; 13 imagens em `assets/`.*

### Fase 2 — Fundação `src/`

- **MT-08** · `src/theme/index.js` com `cores`, `espacamentos`, `raios`, `tipografia` e
  `fontes` (sistema + Archivo para display) convertidos do `globals.css` (tabela da §3.6).
  *Nenhuma cor hex fora deste arquivo no restante do projeto.*
- **MT-09** · `src/constants/lista.js` (cópia da referência) e `src/constants/campeonato.js`
  (posições, colunas P/J/V/E/D, filtros Encerrados/Próximos).
  *Exportam `listaVirtualizada`, `extrairChave`, `POSICOES`, `COLUNAS_TABELA`.*
- **MT-10** · `src/utils/validacao.js` no padrão da referência + regras do Várzea
  (`validarNumeroCamisa` 1–99, `validarPlacar` ≥ 0, `validarData`, `validarHora`,
  `validarTimesDiferentes`).
  *Funções puras, sem JSX, devolvendo `string | null`.*
- **MT-11** · `src/utils/formato.js`: `formatarData` (ISO → dd/mm/aaaa), `pluralizar`,
  `iniciaisDoTime`.
  *Cobre o `formatDate` que hoje mora dentro de `fixtures-manager.tsx`.*

### Fase 3 — Atoms

- **MT-12** · `atoms/Label.js` com variantes `display`, `titulo`, `subtitulo`, `corpo`,
  `legenda` e `rotulo` (o `text-[11px] uppercase tracking-wider` que se repete 14 vezes).
  *Nenhum `fontSize` solto nos componentes seguintes.*
- **MT-13** · `atoms/Button.js` com variantes `primario`, `secundario`, `perigo`,
  `fantasma`, tamanhos `md`/`sm`/`icone` e estados `carregando`/`desabilitado`.
  *Cobre os 9 formatos de botão usados hoje.*
- **MT-14** · `atoms/Input.js` (`forwardRef`, foco, erro, ícone à esquerda) e
  `atoms/TextArea.js`.
  *Substituem `inputClass` e os 3 inputs inline.*
- **MT-15** · `atoms/Select.js` — substituto RN do `<select>` nativo (Pressable + Modal,
  sem dependência nova).
  *Usado por equipe, posição, mandante, visitante e partida.*
- **MT-16** · `atoms/Badge.js` — pílulas ("Rodada 4", "Finalizado", "1º Colocado",
  "8 Gols"), variantes `destaque`, `neutro`, `primario`.
  *Cobre as 8 pílulas das telas do torcedor.*
- **MT-17** · `atoms/Escudo.js` (escudo de time, 3 tamanhos) e `atoms/Avatar.js` (foto
  redonda com anel) — substituem `next/image`.
  *Recebem a fonte via `require()` de `assets/`.*
- **MT-18** · `atoms/Icone.js` — fachada sobre o `lucide-react-native` (D3), já com os
  tamanhos e cores do tema.
  *Nenhum outro arquivo importa `lucide-react-native` direto; trocar de biblioteca depois
  mexe em 1 arquivo.*

### Fase 4 — Molecules

- **MT-19** · `ErrorMessage.js`, `SuccessMessage.js` e `EstadoCarga.js` (adaptados da
  referência e do `admin/ui.tsx`).
- **MT-20** · `FormField.js` e `SelectField.js` (Label + campo + mensagem de erro).
- **MT-21** · `SectionCard.js` (título + descrição + conteúdo, do `admin/ui.tsx`) e
  `LeaderCard.js` (cabeçalho com ícone + lista, de `stats-leaders.tsx`).
- **MT-22** · `InfoChip.js` (ícone + texto em fundo secundário: horário, local, data) e
  `SearchBar.js`.
- **MT-23** · `TeamBadge.js` (escudo + nome) e `TeamLine.js` (escudo + nome + placar com
  destaque do vencedor), ambos com `memo`.
- **MT-24** · `MatchCard.js` — card de partida nos dois estados (finalizado / agendado),
  com `memo`.
- **MT-25** · `StandingRow.js` — linha da classificação com a faixa de classificado.
- **MT-26** · `PlayerRankRow.js` (medalha 1º/2º/3º + avatar + valor) e `StatCard.js`
  (destaque de artilheiro / melhor ataque).
- **MT-27** · `TeamRow.js` (linha do diretório de times) e `SquadRow.js` (linha do elenco).
- **MT-28** · `Stepper.js` e `CardToggle.js` (gols e cartões da súmula).
- **MT-29** · `AdminListItem.js` — linha com editar/excluir, reutilizada por equipes,
  jogadores e partidas.

### Fase 5 — Templates

- **MT-30** · `templates/TorcedorTemplate.js` — cabeçalho verde + chips + corpo + safe area
  (hoje duplicado nas 5 páginas).
- **MT-31** · `templates/CenteredTemplate.js` (login do admin, com tratamento de teclado) e
  `templates/ListTemplate.js` (título fixo + `FlatList`), adaptados da referência.

### Fase 6 — Serviços e dados

- **MT-32** · `services/config.js` + `services/api.js` (cópia da referência, com a URL do
  backend do Várzea e a flag de dados locais).
- **MT-33** · `services/storage.js` com `expo-secure-store` (token, sessão e dados do admin).
- **MT-34** · `services/mock/dados.js` — centraliza os seeds hoje espalhados em 6
  componentes, num formato único de `Time`, `Jogador` e `Partida`.
- **MT-35** · `services/time.js`, `jogador.js`, `partida.js` e `estatistica.js` — funções
  `async` com a mesma assinatura dos serviços da referência.
  *Nenhuma tela lê array literal; toda leitura passa por um serviço.*
- **MT-36** · `services/auth.js` — `login`, `logout`, `sessaoAtiva` e `obterSessao` do
  organizador, com a credencial de demonstração documentada no README.
  *O painel deixa de ser acessível sem sessão.*

### Fase 7 — Navegação

- **MT-37** · `navigation/opcoes.js` + `navigation/acoes.js` (header verde, `ID_PILHA_RAIZ`,
  `voltarAoInicio`, `voltarAoLoginAdmin`).
- **MT-38** · `navigation/TorcedorTabs.js` (abas Campeonato | Times | Sobre) e
  `navigation/CampeonatoStack.js` (Início | Tabela | Jogos | Estatísticas via chips).
  *A rota `/sobre` quebrada deixa de existir.*
- **MT-39** · `navigation/AdminDrawer.js` (Equipes | Jogadores | Jogos | Súmula + "Sair"
  com `Alert.alert`) e `App.js` final com a pilha raiz.
  *Fluxo completo: Torcedor → Área do ADM → Login → Painel → Sair → Torcedor.*

### Fase 8 — Organisms e screens do torcedor

- **MT-40** · `CabecalhoCampeonato` + `NavChips` + `InicioScreen` (`ProximaPartida`,
  `Destaques`, `BannerCompartilhar`).
- **MT-41** · `TabelaClassificacao` + `TabelaScreen` (FlatList, carregando/erro/vazio).
- **MT-42** · `ListaPartidas` + `JogosScreen` (filtros Encerrados/Próximos, FlatList,
  pull-to-refresh).
- **MT-43** · `LideresEstatisticas` + `EstatisticasScreen`.
- **MT-44** · `DiretorioTimes` + `TimesScreen` (busca + elenco expansível) e `SobreScreen`.

### Fase 9 — Organisms e screens do admin

- **MT-45** · `LoginAdminForm` + `AdminLoginScreen` (validação, carregando, erro,
  login automático).
- **MT-46** · `FormEquipe` + `ListaEquipes` + `AdminEquipesScreen` (criar/editar/excluir,
  escolha de escudo).
- **MT-47** · `FormJogador` + `ListaJogadores` + `AdminJogadoresScreen`.
- **MT-48** · `FormPartida` + `ListaPartidasAdmin` + `AdminJogosScreen`.
- **MT-49** · `FormSumula` + `AdminSumulaScreen` (placar + eventos por jogador).
- **MT-50** · Ligar admin ↔ torcedor: o que é cadastrado no painel aparece nas telas do
  torcedor (via `services` + `storage`).
  *Cadastrar uma equipe no painel muda a lista em "Times".*

### Fase 10 — Pontas soltas e acabamento

- **MT-51** · `PartidaDetalheScreen` ligada aos botões "Ver Detalhes" / "Ver Súmula".
- **MT-52** · Ações pendentes: "Notificações" e "Compartilhar Campeonato" (`Share` nativo
  do RN ou `Alert`, no padrão `emConstrucao` da referência).
- **MT-53** · Varredura final: nenhum import de `next/*`, `lucide-react` (web), `tailwind`
  ou `clsx`; nenhum `className`; nenhuma cor fora do tema.
  *`grep -r "className\|next/\|tailwind" src/ App.js` sem resultados.*

### Fase 11 — Documentação e validação

- **MT-54** · `README.md` no formato do README da referência (requisitos, instalação, como
  rodar, credencial de teste, tabela de telas, estrutura Atomic, problemas comuns).
- **MT-55** · Rodar o app: `npx expo start`, abrir no Expo Go/emulador, percorrer as 7
  telas e o fluxo do admin, e registrar o resultado.
  *O app abre e navega em dispositivo/emulador — o entregável "é um app mobile".*

---

## 8. Ordem de execução

Fases 0 → 11 em sequência. Dentro de uma fase as MTs podem ser feitas em qualquer ordem,
exceto: MT-08 (tema) antes de qualquer componente; MT-12/13/14 antes das molecules;
MT-32..36 (serviços) antes das screens; MT-37..39 (navegação) antes da MT-40.

Sugiro revisar comigo ao fim de **cada fase** (não a cada MT) — assim você vê blocos
funcionando, e não arquivos soltos.

---

## 9. Política de commits (proposta — você decide quando mandar)

- Branch `feat/migracao-react-native`, sem tocar na `main`.
- Um commit por MT, mensagem em português no formato `tipo(escopo): descrição` — ex.:
  `feat(theme): adiciona tokens do tema Copa Várzea`,
  `refactor(nav): substitui App Router por React Navigation`,
  `chore(build): remove tooling do Next.js`.
- Corpo do commit citando o número da MT.
- `git push` e PR só quando você mandar.
