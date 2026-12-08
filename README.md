# VárzeaApp — Campeonatos (Expo)

App mobile multi-campeonatos, com um **hub público** para pesquisar e abrir
campeonatos, **visão do torcedor** (próxima partida, tabela, jogos, estatísticas
e elencos) e **painel do organizador** (equipes, jogadores, agenda e súmula).

Construído em **React Native + Expo**, com **Atomic Design**, **React Navigation**
(pilha + abas + menu lateral) e camada de **services** isolada — seguindo a
organização dos projetos de referência da disciplina de Desenvolvimento para
Dispositivos Móveis.

Os dados vêm de uma **API REST própria** (`varzea-api`, na pasta vizinha) com
**PostgreSQL**. O app é só o cliente: **suba a API antes** — veja
[Origem dos dados](#origem-dos-dados).

Usa **câmera, galeria, GPS, notificações locais** e **armazenamento seguro de
credenciais** — veja [Recursos nativos e permissões](#recursos-nativos-e-permissões).

## Requisitos

- Node.js **22** (há um `.nvmrc` — rode `nvm use` antes dos comandos npm)
- Expo Go no celular **ou** emulador Android / simulador iOS
- O backend `varzea-api` rodando, com PostgreSQL — sem ele o app abre e mostra
  erro de conexão em toda tela

> Com Node 20 o Metro Bundler não inicia, e o sintoma no emulador é uma tela
> vermelha **"Unable to load script"** — que parece erro de código, mas não é.

## Instalação

```bash
nvm use          # se usar nvm
npm install
```

## Rodar

```bash
npx expo start
```

Depois escaneie o QR code com o **Expo Go**, ou abra direto no emulador:

```bash
npx expo start --android
# ou
npx expo start --ios
```

## Acesso ao painel do organizador

A área do torcedor é aberta, sem login. Para entrar no painel, toque em
**Área do ADM** no hub ou dentro de um campeonato. Após autenticar, escolha
qual campeonato administrar ou crie outro com nome e logo opcionais.

| Login | Senha |
|-------|-------|
| `organizador@varzea.com` | `varzea2026` |

A sessão fica gravada no aparelho: ao reabrir o app e tocar em *Área do ADM*,
o login é pulado. O item **Sair** do menu lateral encerra a sessão.

### Onde cada coisa é gravada

`src/services/storage.js` separa duas gavetas, e só ele sabe qual é qual —
quem chama pede `salvarLocal` / `obterLocal` e não conhece o SecureStore:

| Gaveta | Onde | O que guarda | Sai no logout |
|--------|------|--------------|---------------|
| Segredo | `expo-secure-store` (Keychain no iOS, EncryptedSharedPreferences no Android) | o token da sessão | sim |
| Local | `AsyncStorage` | usuário, foto de perfil, preferências de aviso e qual campeonato está selecionado | só o que é da sessão |

Campeonato, equipe, jogador e partida **não** ficam no aparelho: são do
servidor. O que sobrou aqui é escolha de quem segura o celular.

A **senha nunca é gravada** — ela só existe no estado do formulário de login.
O cofre é aberto com `WHEN_UNLOCKED_THIS_DEVICE_ONLY`: o token exige o aparelho
desbloqueado e não vai para backup nem para outro aparelho.

## Telas

| Tela | Função |
|------|--------|
| Campeonatos | pesquisar campeonatos e abrir sua visão pública |
| Início | próxima partida, destaques (artilheiro e melhor ataque) e compartilhar |
| Tabela | classificação do grupo com P/J/V/E/D |
| Jogos | calendário filtrado por Encerrados / Próximos |
| Estatísticas | assistências, artilharia, melhor defesa, pior ataque e disciplina |
| Times | busca de equipes e elenco expansível |
| Sobre | o que é o app e como os dados funcionam |
| Painel · Campeonatos | criar campeonatos e selecionar qual administrar |
| Partida | detalhe do confronto e os dois elencos |
| Painel · Equipes | cadastrar, editar e excluir equipes sem partidas finalizadas |
| Painel · Jogadores | montar o elenco de cada equipe sem apagar jogadores com estatísticas |
| Painel · Jogos | agendar confrontos |
| Painel · Súmula | lançar placar e eventos (gols e cartões) |
| Painel · Câmera e GPS | estado das permissões e teste de cada recurso nativo |
| Painel · Configurações | ligar/desligar avisos, marcar o campeonato como finalizado e excluir o campeonato selecionado com seus dados |

Publicar uma súmula atualiza o placar, o cartel dos jogadores e a
classificação — e o resultado aparece nas telas do torcedor.

## Recursos nativos e permissões

Todo acesso a recurso do aparelho passa por **`src/services/nativos.js`** —
nenhuma tela importa `expo-camera`, `expo-location` ou `expo-notifications`
direto. Trocar de biblioteca mexe num arquivo só.

| Recurso | Onde aparece | Pacote |
|---------|--------------|--------|
| Câmera e galeria | escudo da equipe e foto do jogador | `expo-image-picker` |
| Localização | marcar onde fica o campo, ao agendar um jogo | `expo-location` |
| Notificação local | súmula publicada e jogo novo na agenda | `expo-notifications` |
| Cofre de credenciais | token da sessão do organizador | `expo-secure-store` |

### Quando o app pede permissão

A permissão é pedida **na hora do uso**, nunca na abertura do app: assim o
usuário entende para que serve, e negar um recurso não trava os outros.
Tocar em *Tirar foto* é o que dispara o pedido da câmera; agendar um jogo e
tocar em *Usar minha localização* é o que dispara o pedido do GPS.

Se a permissão for negada, a tela mostra o motivo e segue funcionando sem
aquele recurso — a foto fica opcional e o campo continua sendo texto livre.
Para rever o que já foi concedido, use **Painel · Câmera e GPS**; permissão
negada em definitivo só volta pelos Ajustes do sistema.

### Notificações

São **avisos locais**, agendados pelo próprio aparelho — não existe servidor
de push neste projeto. Eles respeitam os switches de **Painel · Configurações**,
e uma falha ao notificar nunca derruba a ação principal: a súmula é publicada
mesmo que o aviso não saia.

No Expo Go o Android pode mostrar um aviso sobre notificações push; ele não
afeta este app, que não usa push remoto. Para testar os recursos nativos sem
nenhuma ressalva, o caminho garantido é um *development build*
(`npx expo run:android`), que precisa de Android Studio instalado.

### Declarações de permissão

Os textos que o sistema exibe ao pedir cada permissão estão no `app.json`:
`infoPlist` (iOS) e `permissions` + plugins (Android). Mudar de ideia sobre
quais recursos o app usa é mudar esse arquivo — e, como ele vira código
nativo, exige refazer o build.

## Origem dos dados

Tudo vem da API REST `varzea-api` + PostgreSQL. O caminho de qualquer tela:

```
tela → src/services/<recurso>.js → apiRequest → fetch → varzea-api → Postgres
```

Três arquivos fazem a ponte:

| Arquivo | Papel |
|---------|-------|
| `src/services/config.js` | descobre a URL da API |
| `src/services/api.js` | `apiRequest`: Bearer, timeout, 401, e upload de imagem |
| `src/services/mapear.js` | traduz a convenção da API (`id_equipe`, `gols_sofridos`) para a das telas (`id`, `golsSofridos`) |

### Como a URL da API é escolhida

A primeira que existir, nesta ordem:

1. `EXPO_PUBLIC_API_URL`, se você definir
2. **o IP do Metro, porta 8080** — o caso normal: o celular já está falando com
   esta máquina pelo Metro, e a API está no mesmo IP
3. `10.0.2.2:8080` no emulador Android, `localhost:8080` no resto

Com a API rodando nesta máquina e o Expo Go conectado, não há nada a configurar.

### Número não é campo: é soma de evento

Gol, assistência, cartão e gol sofrido **não são colunas do jogador**. A súmula
grava eventos, e classificação, artilharia e defesa são `VIEW` em SQL que somam
esses eventos. Duas consequências práticas:

- corrigir uma súmula corrige a tabela inteira sozinha;
- republicar a mesma súmula não soma de novo (`PUT` substitui).

Por isso o formulário do jogador mostra o cartel **em leitura**, e a súmula pede
**quem pegou jogo no gol**: o gol sofrido vai para o goleiro escalado naquela
partida, e não para todo jogador cadastrado como goleiro.

### Verificação do contrato

```bash
node scripts/verificar-contrato.js   # precisa da API no ar
```

Cria um campeonato pela própria API, publica uma súmula, confere campo por campo
se tudo o que `mapear.js` lê existe na resposta, e apaga o que criou. É o que
pega o defeito silencioso: a API para de mandar um campo, e a tela só mostra
vazio — sem erro nenhum.

## Estrutura (Atomic Design)

```
App.js                      pilha raiz + NavigationContainer + SafeAreaProvider
index.js
assets/                     escudos, fotos e ícone do app
src/
├── components/
│   ├── atoms/              Label, Button, IconButton, Input, Select, Badge,
│   │                       Avatar, Escudo, Icone
│   ├── molecules/          FormField, SelectField, ErrorMessage, SuccessMessage,
│   │                       EstadoCarga, SectionCard, LeaderCard, InfoChip,
│   │                       SearchBar, TeamBadge, TeamLine, MatchCard,
│   │                       StandingRow, PlayerRankRow, StatCard, TeamRow,
│   │                       SquadRow, HighlightRow, CartoesResumo, Stepper,
│   │                       CardToggle, AdminListItem, ListaVazia,
│   │                       SeletorImagem, MarcadorLocal
│   ├── organisms/          CabecalhoCampeonato, NavChips, ProximaPartida,
│   │                       Destaques, BannerCompartilhar, TabelaClassificacao,
│   │                       ListaPartidas, LideresEstatisticas, DiretorioTimes,
│   │                       LoginAdminForm, FormCampeonato, FormEquipe, FormJogador,
│   │                       FormPartida, FormSumula
│   └── templates/          TorcedorTemplate, CenteredTemplate, ScreenTemplate
├── screens/                as telas reais (hub, torcedor e painel)
├── navigation/             TorcedorTabs, CampeonatoStack, AdminDrawer, acoes, opcoes
├── services/               sem UI (api, auth, storage, campeonato, nativos, avisos,
│                           preferencias, perfilLocal, time, jogador, partida, estatistica)
├── theme/                  tokens: cores, espaçamentos, raios, tipografia, fontes
├── constants/              janela da FlatList, domínio do campeonato, mapa de imagens
└── utils/                  validação e formatação (funções puras)
```

A dependência sempre aponta para baixo: a **screen** combina **organisms**, que
combinam **molecules**, que combinam **atoms**. Um atom nunca importa uma screen.
O `App.js` contém **apenas a navegação**.

## Navegação

```
Stack raiz
├── Campeonatos (hub público)
├── Torcedor (abas inferiores; campeonato selecionado)
│   ├── Campeonato (pilha) → Início | Tabela | Jogos | Estatísticas
│   ├── Times
│   └── Sobre
├── PartidaDetalhe
├── AdminLogin
├── AdminCampeonatos (criação e seleção)
└── AdminArea (menu lateral) → Equipes | Jogadores | Jogos | Súmula + Sair
```

As quatro seções do campeonato são trocadas pelas chips do topo
(`organisms/NavChips`), que navegam dentro da pilha `CampeonatoStack`.

## Material de referência

A organização deste projeto segue os materiais da disciplina, disponíveis no
repositório de referência
[`desenvmobile`](https://gitlab.com/marcos.moretto/desenvmobile):
Atomic Design e layout, navegação, formulários e validação, listas e
desempenho, e consumo de REST com carregamento e erro.

## Problemas comuns

- **Metro não sobe**: Node antigo — rode `nvm use` / Node 22.
- **Tela vermelha "Unable to load script"**: mesma causa acima.
- **Fontes não carregam**: confira a conexão na primeira execução;
  `@expo-google-fonts/archivo` baixa os arquivos no build.
- **Erro de conexão em toda tela**: a API não está no ar, ou o celular não
  alcança esta máquina. Abra `http://<ip-da-maquina>:8080/varzea/api/v1/campeonatos`
  no navegador do celular: se não responder, é rede (firewall ou Wi-Fi
  diferente), não o app.
- **App abre vazio**: banco novo não tem campeonato. Entre em *Área do ADM* e
  crie um — ou rode o seed do `varzea-api` com `--exemplo`.
- **Permissão negada não pergunta de novo**: é o sistema, não o app — depois
  de negar duas vezes, só pelos Ajustes do aparelho.
- **Foto sumiu**: a câmera devolve um arquivo no cache do app, e o sistema
  pode limpar esse cache. O escudo volta a mostrar as iniciais; basta tirar
  outra.
- **GPS não responde no emulador**: o Android Emulator só tem a posição que
  você define em *Extended controls · Location*.
