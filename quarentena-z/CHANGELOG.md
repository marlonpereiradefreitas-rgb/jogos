# Changelog

## [1.0.190]

- **Equilíbrio das torres:** as linhas fortes demais (minas, dardos, lança-chamas, demolição, railgun e canhão antitanque) causam menos dano, e as fracas (veneno, médicas, ácido, tesla) causam mais. Os preços não mudaram.
- **Equilíbrio das ascensões:** as mais fracas ficaram mais fortes e as dominantes, um pouco menos.
- Partidas salvas em versões anteriores continuam com os valores antigos.

## [1.0.180]

- **XP das torres:** cada torre começa com 0 XP; o XP libera os upgrades, que depois são comprados com moedas.
- **Fortalezas 3D:** a base defendida de todos os mapas foi refeita, com muralhas, bastiões, portão e o prédio do mapa no alto.
- **Correção:** as Configurações voltaram a abrir durante a partida, e o fim de jogo aparece depois de usar Continuar.

## [1.0.170]

- **Botões no celular:** Configurações e Início durante a partida ganharam tamanho de dedo.
- **Mapas carregam mais rápido no celular:** o cenário é pintado na resolução da tela e gasta menos memória.

## [1.0.160]

- **Seleção de mapas instantânea:** as miniaturas agora vêm prontas; no celular a tela levava vários segundos para abrir.
- **Menus leves:** o fundo animado para quando uma janela está aberta e roda mais devagar no celular (Bestiário e Arsenal ficaram bem mais fluidos).
- **Menos memória:** imagens de mapas anteriores são liberadas ao trocar de mapa.

## [1.0.150]

- **Menos lag nas ascensões:** as auras agora são guardadas em imagem e atualizadas poucas vezes por segundo.
- **Golpes e infectados mais leves:** menos golpes desenhados ao mesmo tempo no celular, e sombras e barras de vida mais baratas.
- **Computadores fracos:** além de reduzir efeitos, o jogo agora baixa a resolução e desliga o tremor de tela quando não acompanha.

## [1.0.140]

- **Mapa especial Morro do Bode (31 mapas):** uma homenagem com cenário de fazenda na montanha, curral com a estátua do Bode e rebanho pastando.
- **Sino do Bode:** toque no sino durante a onda e um bode gigante desce a trilha atropelando a horda. Recarrega em 45 s.
- **Bode Dourado:** aparece nas ondas 4, 8, 12... Toque nele antes que fuja para ganhar moedas.
- **Penhascos, Bode Negro e 2 conquistas:** torres nos penhascos ficam mais fortes, os chefes viram Bode Negro e há 2 conquistas secretas novas (85 no total).

## [1.0.130]

- **Visual realista:** sem contorno de desenho, com materiais foscos, granulado, luz e sombra.
- **Tropas:** combatentes em proporção humana, com botas, colete e capacete, sobre chão batido com cascalho.
- **Domadora de Feras:** guerreira refeita, com couro, pele, trança, chifres curvos e lança.
- **Feras:** todas redesenhadas com pele, escamas e penas: T-Rex, piranhas, barracuda, tubarões, orca, megalodon, falcão, coruja, águia, condor, fênix e as três ascensões.

## [1.0.120]

- **Tropas no chão:** nenhuma fica mais em cima de torre ou pedestal; cada uma pisa no solo com os apetrechos ao redor.
- **Domadora de Feras:** também no chão, maior, entre presas e estandartes; a Rainha das Feras fica de pé entre crânios.
- **Ascensões:** a plataforma virou uma marca luminosa no solo.

## [1.0.110]

- **Torres:** as 26 ganharam um bastião alto em 3D, com um detalhe próprio de cada uma.
- **Domadora de Feras:** nova personagem, guerreira com cajado, chifres e capa, em um rochedo cercado de presas.
- **Feras:** maiores, com mais detalhes e brilho nas formas avançadas.
- **Ascensões das feras:** Tirano do Abismo, Leviatã e Ceifadora dos Céus, e a Rainha das Feras no trono de crânios.
- **Todas as ascensões:** fumaça negra, fendas em brasa no chão e um olhar nas sombras.

## [1.0.100]

- **Domador de Feras:** sem melhoria não há fera; cada linha traz uma (terra, água ou ar) com arte nova e mecânica própria. A da água só existe onde há água e nunca sai dela.
- **Lagos** nos mapas que não tinham água (menos na cratera de lava e na lua).
- **Torres com tema próprio:** pedestal e enfeites de cada elemento; ascensões com aura diferente e golpe supremo.
- **Bases defendidas** com muralha, torres, vitral e farol.
- **Arsenal completo:** tema por torre, patentes de XP, atributos e prévia da ascensão.
- **Resolução** Automática, Alta, Média ou Baixa, nas configurações.
- **Medalhas desenhadas**, uma forma por dificuldade e por modo.
- **Nome da torre** ao tocar ou clicar nela.

## [1.0.90]

- **Arsenal:** cada torre tem tela própria com arte grande, XP, árvore de melhorias e prévia animada do ataque (no menu e no painel da torre em partida).
- **Golpe de cada linha:** a partir do nível 3, cada linha de melhoria de cada torre solta um golpe próprio.
- **Domador de Feras:** feras da terra, da água e do ar, conforme a linha escolhida.
- **Torres e ascensões:** pedestal nobre a partir do nível 3 e aura animada nas ascensões.
- **7 mapas novos, 30 no total:** névoa, apagão, veios de ouro, três entradas e 3 mapas secretos.
- **Cenários animados:** sombras de nuvens, aves e ondas na água.
- **6 modos de jogo, medalhas e 83 conquistas**, várias delas secretas.

## [1.0.80]

- `modules/map-mechanics.js`: cinco mapas (bifurcacao, fenda, lagogelado, usina, represa).
- Pista com várias entradas e trechos ligados por portal.
- `rules: 3`: torre não ocupa a silhueta de obstáculos nem de construções do cenário. Partidas salvas antes mantêm a regra antiga.
- Teste `tools/test-mechanics.js` na CI.
- Salas online: os jogadores precisam estar na mesma versão.

## [1.0.71]

- Face lateral no `block` e nos telhados, sombra projetada de torres e zumbis, base 14% maior, desabamento ao demolir.
- Telas altas (`settingsScreen`, `aboutScreen`, `techScreen`, `endScreen`) com `safe center`.
- Guia de barreiras do Bestiário e cartão no Manual atualizados; botão do instalador sem número de versão antigo.

## [1.0.70]

- Novo módulo `modules/map-obstacles.js`: 45 obstáculos em 14 mapas (círculos e cápsulas), com arte 3D própria e entulho após demolir.
- Regra: o tiro direto (projéteis, feixes, cone, pulsos e correntes) é bloqueado. Morteiros, minas, drone, base de suprimentos e ascendidas passam por cima; sniper e direcional contornam do nível 4 das linhas 2 ou 3.
- Partidas salvas antes continuam com as regras antigas (`rules: 1`). Salas online exigem os dois na mesma versão.
- Mapas: pista elevada, platôs, margens afundadas.
- Correções: nomes dos mapas no PC, sobreposição dos poderes do comandante, dica de construção e painel no celular.
- Teste `tools/test-obstacles.js` na CI.

## [1.0.62]

- Co-op: sala do anfitrião refeita quando a conexão direta morre; mais tempo e novas tentativas para entrar; erro diferente para sala inexistente e rede que bloqueia; sala registrada no servidor próprio mesmo se ele estiver acordando. Novo teste `tools/e2e-servidor.js`.
- Celular: duas colunas no lado esquerdo em telas de até 340px de altura; chip da sala fora da vida/moedas; poderes saem da frente do Cancelar.
- Ícones da loja em canvas de memória e redesenhados após abrir e ao voltar ao jogo.

## [1.0.61]

- Site: botão "Instalar no celular" na abertura, no menu e na seção de downloads.

## [1.0.60]

- Site oficial novo em `site/`, publicado na raiz do Pages; o jogo passa a ser `jogar.html`. Convites antigos (`?sala=`) e o app instalado continuam abrindo o jogo.
- `tools/build-pages.js` monta o Pages; `site/build-assets.js` gera textos e imagens a partir do jogo.
- O jogo não se recarrega mais na primeira visita; sem internet, abre direto.
- Retratos de torre fora do campo não ficam mais sujeitos ao limite de imagens por quadro.

## [1.0.59]

- Celular: obstáculos pré-desenhados; orçamento de imagens novas por quadro (torres e zumbis); cache de torres menor e na resolução da tela; 12 ângulos de mira.
- Interface atualizada 10 vezes por segundo no celular; botões táticos só mudam quando o estado muda.
- Resolução adaptativa quando o aparelho não acompanha; círculos de alcance de suporte e gelo só na torre selecionada.

## [1.0.58]

- Instalador do Windows refeito (`installer/`): interface própria em NSIS no lugar da padrão do electron-builder, com arte gerada a partir do jogo.
- Atualiza sobre a instalação anterior (mesmo identificador), preserva o progresso e remove os restos do instalador antigo.
- O release testa instalação e remoção no Windows antes de publicar.

## [1.0.57]

- Ascensões redesenhadas (`modules/ascension-art.js`).
- Mapas: meio-fio, luminárias, medalhões, margens dos lagos, plataforma das bases; santuário e lago da Clareira refeitos.
- Loja em duas colunas no celular; poderes e habilidades lado a lado na parte de baixo.
- A base aparece inteira no enquadramento.

## [1.0.56]

- Painel da torre: faixa ilustrada, retrato no cenário, enfeites e ficha do setor próprios de cada mapa (`modules/panel-art.js`).
- Partículas do ambiente na faixa (só no PC).

## [1.0.55]

- Celular deitado: mapa em tela cheia, comandos em trilhos laterais, torres desenhadas maiores e área de toque maior.
- Celular: sprites de zumbis e torres no tamanho da tela, sem desfoque sobre o jogo, menos leituras de layout por quadro.
- Painel de upgrades com tema por mapa (cores, textura e emblema).
- O cenário do mapa vai até as bordas; um contorno marca a área de construção.

## [v1.0.54] — 2026-12-31

### Correções no celular
- Rolar a lista de torres com o dedo não inicia mais uma construção.
- Construção por toque: tocar, ou arrastar para ajustar e soltar.
- O mapa é reenquadrado para a pista não ficar sob as barras.
- Gaveta de torres sem botões por cima; painel da torre com números e upgrades visíveis.
- Dica de construção, relatório de fim de partida e dificuldades sem sobreposição ou corte.
- Fechar o menu de táticas não seleciona mais o que está atrás.

## [v1.0.53] — 2026-12-31

### Equilíbrio das ascensões (medido em simulação)
- Mais fortes: Atirador, Bumerangue, Tesla, Gelo, Veneno, Ácido, Engenheiro, Nano-Médica, Apoio, Farol e, de leve, Sniper, Dinossauro e Usina de Minas.
- Mais fraca: Torre de Estase.
- O veneno ascendido contagia até 14 vizinhos (antes 4).
- Correção: o bônus de cadência nas vizinhas das ascensões do Engenheiro e da Estação de Apoio não era aplicado.

## [v1.0.52] — 2026-12-31

### Interface
- Bestiário com o retrato de cada infectado e uma dica de como derrotá-lo; lista maior no celular deitado.

### Arte
- `modules/field-art.js`: minas, portais, barricadas e bombardeio redesenhados.

## [v1.0.51] — 2026-12-31

### Arte
- As torres voltaram ao visual cyberpunk da v1.0.40, a pedido. `modules/tower-mk2.js` foi removido.

## [v1.0.50] — 2026-12-31

### Jogabilidade
- Cada torre tem uma ascensão própria (nome, multiplicadores e mecânicas), descrita no painel.
- O Domador Jurássico não invoca mais raptores; o T-Rex ficou mais forte e os upgrades que afetavam os filhotes foram trocados.

### Arte
- `modules/tower-mk2.js`: torres não ascendidas redesenhadas, com peças próprias por linha e por nível. A ascensão mantém o visual anterior.
- `modules/dino-art.js`: T-Rex novo.
- `modules/zombie-art.js`: infectados e chefes redesenhados.

### Interface
- Tela inicial refeita (`home.css`, `modules/home-showcase.js`).

## [v1.0.40] — 2026-12-31

### Jogabilidade
- Upgrades que só repetiam cadência ou dano foram trocados por mecânicas: ricochete, tiros em leque, execução, explosão ao abater, marca de alvo, corrosão de armadura, empurrão, foco crescente, disparo carregado e bônus por abate.

### Arte
- Torres em estilo cyberpunk, com peças diferentes por linha de upgrade e por nível.
- `modules/attack-art.js`: projéteis, feixes e pulsos próprios de cada torre.
- `modules/zombie-art.js`: infectados e chefes redesenhados, em resolução maior.
- Árvores e pinheiros novos, contornos mais suaves, granulação no terreno e uma base defendida própria para cada um dos 18 mapas.

### Interface
- `theme-cyber.css`: indicadores de vida, moedas, onda e zumbis, botões por função, loja e painel da torre.
- Barras de vida dos infectados e da base redesenhadas.
- O mapa aparece inteiro, com moldura, no lugar do terreno estendido nas bordas.

## [v1.0.30] — 2026-12-31

### Arte
- Novo módulo `modules/tower-art.js`: as 26 torres em pseudo-3D (36 ângulos, sprites em cache), com plataforma, patente e brilho por nível.
- Novo módulo `modules/map-art.js`: os 18 mapas com terreno por ruído, detalhes de solo, estrada em camadas, líquidos com profundidade, cenário 3D e obstáculos demolíveis.
- Fundo pintado em resolução maior (2x no PC, 1,5x em telas pequenas).
- Ícones da loja e retratos em resolução maior.
- Novo módulo `modules/home-showcase.js`: vitrine animada na tela inicial (PC).
- Céu, botões do menu e cartões de seleção de mapa redesenhados.

A jogabilidade não mudou: caminhos, alcances, custos e zonas bloqueadas são os mesmos.

## [v1.0.29] — 2026-12-31

### Salas online
- **Sincronização pelo relógio do Host** (`modules/coop-lockstep.js`): o convidado pede o comando, o Host valida e carimba o tick, e todos aplicam no mesmo passo. Antes cada aparelho avançava sozinho e as partidas se separavam.
- Velocidade, pausa, onda automática e reinício valem para todos.
- Entrada ou retorno no meio da partida reconstrói o jogo pelo histórico de comandos.
- Comandantes da IA passam a existir em todos os aparelhos.
- Voltar de outro aplicativo não derruba mais a entrada na sala.
- Conexão sem resposta (troca de Wi-Fi para 4G) é detectada e refeita.
- O Host detecta a queda de um aliado, e o convidado é avisado quando a sala é encerrada.
- Servidor de sala extra na porta 443.
- Os dois lados precisam estar na v1.0.29.

### Telas
- Tela de sala redesenhada, com convite por link (`?sala=QZ-XXXXXX`) e indicação real do estado da rede.
- Celular: painel da torre entre as barras, tela de fim de jogo inteira e abas do Bestiário e da Conta em uma linha.

### Correções
- O Bestiário não abria (`ZOMBIE_META is not defined`).
- Contagens atualizadas: 26 torres e 22 classes de infectados.

### Testes
- `tools/test-lockstep.js` na CI.
- `tools/e2e-salas.js`: dois ou três navegadores reais contra um broker local.

## [v1.0.28] — 2026-12-31

### Mobile: menu e partida mais limpos + novas mecânicas de combate
- **Correção do menu no celular (paisagem)**: a HUD da partida (vida, moedas, ondas, botões de Velocidade/Pausa) e a barra inferior apareciam por cima do menu inicial. Causa: uma regra de `theme-v19.css` tinha a mesma especificidade da regra de ocultar e vencia por ordem. Agora o menu oculta essas camadas com prioridade própria.
- **Menu inicial compacto em celulares deitados (altura ≤ 520px)**: barra de status em uma linha, botões com títulos quebrando em até duas linhas (sem reticências), descrições secundárias ocultadas para caber sem sobreposição.
- **Mensagens de dica na partida no celular**: descem para abaixo da HUD superior, deixando de ficar cortadas atrás dos botões `Configurações` e `HOME`.

### Mecânicas
- **Sequência de Abates**: cada abate feito até 3 segundos após o anterior encadeia uma sequência. A cada 5 abates seguidos, a base paga um bônus em moedas (`0,6 × sequência`, limitado a 30) e aparece o aviso `SEQUÊNCIA xN`.
- **Onda Impecável**: se a base não perder vida durante a onda, o bônus de conclusão ganha +25% (aviso `ONDA IMPECÁVEL`).
- Ambas são determinísticas: o save por replay continua reproduzindo a partida exatamente.

### Técnico
- Novo teste `tools/test-v1028.js` (sequência, expiração, bônus de onda, determinismo), incluído na CI (`test.yml`).
- Cache do PWA atualizado para `quarentena-z-v19-40` (os navegadores e apps instalados recebem a nova versão).
- Versão do pacote: `1.0.28` (raiz e `quarentena-z/`).

## [v1.0.7] — 2026-11-16

### Enquadramento de Tela e Correção do Rodapé (Sem Cortes)
- **Correção da Altura da Tela e Enquadramento Geral (`#app`, `#stage`, `#main`)**:
  - Fixado `#app` com `height: 100vh; height: 100dvh; max-height: 100dvh; overflow: hidden;` eliminando qualquer rolagem indesejada ou esticamento vertical do layout.
  - `#topbar` ajustado para altura compacta de 52px com `flex-wrap: nowrap; overflow-x: auto; flex-shrink: 0;` e módulos táticos com zoom balanceado (`0.56`), impedindo que o topo dobre de tamanho e empurre a tela do jogo para fora.
  - `#main` e `#stage` com `flex: 1 1 0; min-height: 0; min-width: 0; overflow: hidden;` e canvas `#game` centralizado com DPR controlado e ajuste estrito via `fitCanvas()`.
- **Fim do Corte na Barra Inferior (`#bottombar`)**:
  - `#bottombar` travado com `height: 48px !important; min-height: 48px; max-height: 48px; flex-shrink: 0 !important; flex-wrap: nowrap !important; overflow: hidden;`.
  - Botões `▶ Iniciar onda`, `Reiniciar` e `Cancelar` com altura padronizada de 34px perfeitamente centralizados verticalmente (7px de margem superior e inferior), garantindo bordas 100% visíveis, sem corte pela metade.
  - Barra de progresso dos zumbis (`#progress`) com 30px de altura, centralizada, exibindo a contagem e tipos de infectados com nitidez total.

## [v1.0.6] — 2026-11-16

### 223 Imagens Exclusivas, Pré-carregamento e Árvore BTD6 Completa
- **223 Imagens Gráficas em Alta Resolução (SVG)**: adicionados sprites para todas as 26 torres do jogo em todos os 6 tiers (Base T0, Tiers 1–5 e Paragon) em `quarentena-z/assets/towers/`, e ícones circulares ilustrados para as 3 rotas de upgrade em `quarentena-z/assets/upgrades/`.
- **Destaque das Novas Torres**: Metralhadora Direcional, Domador Jurássico, Usina de Minas e Portal Tático promovidas para as primeiras posições da loja.
- **Sistema de Preload Assíncrono (`preloadAllBtd6Assets`)**: imagens pré-carregadas na inicialização para troca instantânea de skins no mapa e nos retratos do painel sem travamentos.

## [v1.0.5] — 2026-11-16

### Redesign Visual, Invocações e Painel Dinâmico Estilo BTD6
- **Torre com Invocações (`dino` — Domador Jurássico)**:
  - **Sprite Tático e Futurista com LEDs**: redesenhado como cápsula bio-neural octogonal de titânio escuro com 4 faixas de LED e anel neural que acendem intensamente (`t.spawnFlash`) ao invocar aliados ou usar habilidades.
  - **Dinossauro com Animações Fluidas e Evolução de Skin**: animações articuladas de caminhada (`dn.walkT`), ataque de mordida com mandíbula articulada e arco de corte (`dn.biteT`), e rugido sísmico com ondas de choque concêntricas (`dn.roarT`), evoluindo visualmente de **Bio-Raptor** (T0–1) para **Alossauro Blindado** (T2–3) e **Cyber T-Rex Alfa** (T4–5 / Ascendida).
  - **Rastros de Partículas**: pegadas de lama, nuvens de poeira e rastros de energia/veneno/choque para dinossauros, aliados invocados e zumbis afetados.
- **Usina de Minas Terrestres (`minefactory`)**:
  - **Unidade Industrial Militar Compacta**: chassi blindado com faixas de alerta amarelo/preto, dutos de exaustão, tambor automatizado e **rampa/calha ejetora direcional** com pistão hidráulico que lança minas metálicas sobre os ladrilhos da pista (`m.flyT`).
  - **Minas Terrestres com Luzes Piscantes e Estilhaços**: minas metálicas detalhadas no chão com LEDs de alerta vermelho/amarelo piscantes, placa de pressão de titânio, explosão limpa com estilhaços metálicos (`FX.mineBlast`) e atordoamento (`stunZ`) com faíscas elétricas (`FX.stunSparks`).
- **Painel de Inspeção Lateral Retrátil Estilo BTD6 (`#towerPanel`)**:
  - Moldura com retrato dinâmico (`getTowerPortrait`) que muda de skin automaticamente a cada nível/tier comprado (incluindo emblema evoluído do Dinossauro e da Mina Tática).
  - Botão de recolhimento/expansão lateral (`data-act="toggleCollapse"`) com transição acelerada por hardware (`transform: translate3d`), contador exato de abates (`☠ abates`), estatísticas em tempo real, 3 linhas de evolução com indicadores visuais (`btd6-pips`) e botão de venda.
- **Balanceamento, Boss de Alta Velocidade (`speedboss`) e Object Pooling**:
  - Nerf na Torre de Gelo e no Protocolo de Ascensão, economia restrita, hordas fortalecidas nas 40 ondas, chefe mutante veloz (`speedboss`) resistente a lentidão comum e gerenciamento completo via Object Pooling (`_partPool`, `_ringPool`, `_minePool`, `_projPool`, `_allyPool`, `_zombiePool`).

## [v1.0.1] — 2026-11-11

### Interface & Experiência do Usuário (UI/UX)
- **Tela Personalizada de Instalação (`#installModal`)**: acessível no Menu Inicial (`📲 INSTALAR JOGO`), detecta automaticamente PC/Windows, Android (PWA 1 clique via `beforeinstallprompt`) ou iOS/Safari (guia passo-a-passo) e inclui link direto para o instalador `.exe` no GitHub Releases.
- **Tela Personalizada para Voltar ao Home (`#homeConfirmModal`)**: ao clicar em `⌂ HOME` durante a partida ou nas configurações em jogo, exibe alerta tático com resumo ao vivo da operação (**Onda**, **Vida da Base**, **Torres** ativas e **Abates**) antes de evacuar para o menu inicial.
- **Menu Inicial em Paisagem Mobile (`844x390`)**: reorganizado em layout tático de 2 colunas para que todos os botões (`CONTINUAR`, `JOGAR`, `RANKING`, `CONQUISTAS`, `CONFIGURAÇÕES`, `INSTALAR JOGO`) fiquem 100% visíveis acima da dobra sem rolagem.
- **Correção de Overflow Horizontal em Partida Mobile (`844x390`)**: ajustado `#app`, `#bottombar` e `#progress` (`min-width: 0; max-width: 100vw`) para eliminar o esticamento de ~1007px e garantir que `⚙ Configurações`, `⌂ HOME` e `Reiniciar` permaneçam totalmente visíveis dentro da tela (`right <= 836px`).

### Torres & Efeitos Visuais
- **Anel temático por classe**: aro elíptico sutil na cor temática de cada torre sob a base para distinção imediata em telas pequenas (celular).
- **Indicadores de evolução (níveis 1–5)**: pontos luminosos coloridos por tier abaixo da torre.
- **Visual de Ascensão (Paragon)**: anel dourado pulsante + aro tracejado giratório + 2 orbes dourados orbitais com núcleo branco brilhante.
- **Projéteis aprimorados**: núcleo branco de energia em projéteis diretos, ponta incandescente em mísseis/shells e halo neon em globs tóxicos.

### Balanceamento (valores centralizados em `BALANCE`, em `game.js`)
Método: DPS base × cadência dividido pelo custo (alvo único) e revisão da auditoria de ascensões.

| Torre | Atributo | Antes | Depois | Variação | Motivo |
|---|---|---|---|---|---|
| Canhão Antitanque | custo | 620 | 660 | +6,5% | Melhor DPS/custo do jogo (0,197); concorria com todas as outras |
| Guarda de Escopeta | dano | 15 | 16,5 | +10% | DPS/custo baixo (0,081) para uma torre de alcance curto |
| Torre Elétrica | dano | 22 | 24 | +9% | DPS/custo baixo (0,067) mesmo com cadeia de 3 alvos |
| Canhão Eletromagnético | custo | 880 | 940 | +6,8% | Maior DPS/custo pós-upgrade no endgame (0,61/moeda no caminho 1) |
| Torre de Estase | custo | 480 | 450 | -6,2% | Suporte criogênico caro para entrada em partidas iniciais |

### Segurança
- Removido o último `<script>` inline de `index.html` (registro do Service Worker movido para `game.js`) e removido `'unsafe-inline'` de `script-src` na meta CSP do cliente: **0 erros de CSP e 0 erros de console** no navegador.
- `.env.example` limpo (`QZ_SECRET` vazio) e `data/.server_secret` / `data/db.json` removidos do histórico do git.
- `server.js` atualizado com `Cache-Control: no-cache, must-revalidate` para `.html`, `.js`, `.css` e `/sw.js`, evitando servir código antigo após atualizações.
- Versionamento `?v=19.16` nos assets estáticos e `CACHE_VERSION = 'quarentena-z-v19-16'` no `sw.js`.

### Mobile, Performance & Métricas (Antes → Depois)
- **Object Pooling**: partículas (`_partPool`) e anéis de impacto (`_ringPool`) reaproveitados sem realocação contínua durante hordas grandes.
- **Culling de renderização**: partículas e projéteis fora da área visível (`VIEW`) são ignorados antes do desenho.
- **Opção de Economia de Bateria**: seletor de limite de FPS (`60 FPS` vs `30 FPS`) nas Configurações, persistido em `localStorage`.
- **Ciclo de vida mobile**: salvamento automático em `visibilitychange` (hidden) e `pagehide`, Wake Lock durante partidas, bloqueio de `gesturestart`, menu de contexto no canvas e pull-to-refresh (`overscroll-behavior: none`).

| Métrica | Antes | Depois | Como foi medido |
|---|---|---|---|
| Botões em partida mobile (`844x390`) | 26px–28px de altura; `HOME` fora da tela (`right = 1007px`) | **44px** em todos os botões; `HOME` em `right = 836px` (`<= 844px`) | Medição real via `getBoundingClientRect()` no navegador em `844x390` |
| Menu mobile (`844x390`) | Botões a partir de `y = 568px` (exigia scroll) | Todos os 6 botões visíveis acima da dobra (`y <= 389.7px`, `50px` de altura) | Medição real no navegador em `844x390` |
| Erros de console / CSP no navegador | 1 erro de CSP (`inline script` bloqueado) | **0 erros** de console / CSP | Verificação no navegador em `http://localhost:8080` |
| Simulação sob estresse extremo (40 torres, pico 2237 zumbis) | — | **2,76 ms** média/step (pior step **13,7 ms**, abaixo dos 16,6 ms de 60 FPS) | `node tools/stress-logic.js game.js` |
| Tamanho do shell PWA (sem gzip) | — | **423,1 KB** (HTML + JS + CSS + manifest + SW + ícone SVG) | Soma dos arquivos estáticos do shell PWA |
| Instalador Windows (GitHub Release) | — | **76,9 MB** (Setup) / **76,7 MB** (Portátil) | Build `electron-builder` publicado em Releases |

### Auditoria numérica das ascensões (referência)
| Torre / caminho | Custo total | DPS aprox. | DPS por moeda | Observação |
|---|---|---|---|---|
| Canhão Antitanque / 1 | 5420 | 2941 | 0,54 | Muito acima das demais torres de dano (0,1 a 0,3); custo base ajustado (+6,5%) |
| Canhão Eletromagnético / 1 | 6950 | 4248 | 0,61 | Maior DPS/custo pós-upgrade; custo base ajustado (+6,8%) |
| Boomerangue / 3 | 2610 | 1170 | 0,45 | Acima da média (alcance médio, trajetória curva) |

### Licença
- Licença MIT (`LICENSE`).

## [v1.0.2] — 2026-11-11

### Balanceamento das Ascensões (`ASCENSION_BALANCE` em `game.js`)
- **Correção de bug crítico em `recalc()`**: habilidades de suporte (`medstation`/`beacon`) que chamam `recalc()` apagavam os bônus de torres Ascendidas. Agora `applyParagonStats(t)` roda dentro de `recalc()`, preservando 100% da Ascensão.
- **Escala para classes negligenciadas**: dano contínuo (`burnDps`/`poisonDps` × 1,85–2,20), raio de explosão (`splash` × 1,15–1,18), auras de suporte (`auraDmg`/`auraRate`/`auraRange`/`vuln` × 1,35–1,40), renda da Base de Suprimentos (`income` × 2,30) e cura da base (+1/onda).

| Torre / Grupo | Atributo | Antes | Depois | Motivo |
|---|---|---|---|---|
| Padrão (demais torres) | dmg / rate / bigMult | ×3,2 / ×1,7 / ×2,0 | ×2,85 / ×1,55 / ×1,70 | Reduz salto extremo mantendo superioridade clara sobre 3 torres T5 |
| Canhão Antitanque | custo / dmg / rate / bigMult | 4200 / ×3,2 / ×1,7 / ×2,0 | **4700** / ×2,55 / ×1,48 / ×1,50 | Evita que anule todas as demais contra chefes |
| Canhão Eletromagnético | custo / dmg / rate / bigMult | 4900 / ×3,2 / ×1,7 / ×2,0 | **5500** / ×2,50 / ×1,45 / ×1,50 | Maior DPS/custo do jogo no endgame |
| Boomerangue | custo / dmg / rate / bigMult | 3400 / ×3,2 / ×1,7 / ×2,0 | **3600** / ×2,65 / ×1,50 / ×1,60 | DPS acima da média em grupo |
| Lança-Chamas / Veneno / Ácido | custo / DoT | 3300–3800 / ×1,0 DoT | **3000–3600** / ×2,0–2,2 DoT | Ascensão não escalava queimadura nem veneno |
| Atirador / Arqueiro / Escopeta | custo | 3000 / 3100 / 3200 | **2800 / 2900 / 3000** | Tornar ascensões iniciais viáveis antes das ondas finais |
| Gelo / Elétrica / Estase / Suprimentos | custo / utilidade | 3300–3700 / sem escala | **3000–3500** / aura e renda ×1,4–2,3 | Compensar custo alto de 3× T5 em torres de suporte/controle |

## [v1.0.3] — 2026-11-11

### Correção de Seleção de Mapas no Mobile (CSS `v19.19`)
- Corrigida regra em `theme-v19.css` onde `.map-screen .map-card { display: flex !important }` dentro da media query paisagem sobrescrevia `.map-card.hidden-page` e exibia todos os 18 mapas esmagados ao mesmo tempo em 6 linhas. Agora `.map-screen .map-card.hidden-filter, .map-screen .map-card.hidden-page { display: none !important }` garante 6 mapas por página com altura proporcional.
- Alterado `.map-thumb-img` em paisagem mobile para `object-fit: contain !important`, exibindo 100% da área de cada mapa sem cortar bordas.
- Ajustado `.map-bar` e `#btnPlay { width: auto !important }` em paisagem estreita (`667x375` e `844x390`) para manter seletores de dificuldade e o botão `INICIAR OPERAÇÃO ▶` lado a lado sem empurrar nem cortar a grade de mapas.

## [v1.0.4] — 2026-11-12

### Paginação Responsiva dos Mapas no Mobile (`v19.20`)
- Substituído `MAPS_PER_PAGE = 6` fixo pela função `getMapsPerPage()` em `game.js`:
  - **Mobile paisagem** (`IS_MOBILE` ou altura `<= 540px`): **3 mapas grandes por página** (1 linha × 3 colunas em 6 páginas para os 18 mapas), dobrando a altura útil de cada card e exibindo miniatura inteira (`object-fit: contain`), título e descrição sem cortar nada.
  - **Mobile retrato / tablet estreito** (`<= 768px`): **4 mapas por página** (2×2 em 5 páginas).
  - **Desktop**: mantém **6 mapas por página** (3×2 em 3 páginas).
- Removido `backgroundImage: url(...)` com `backgroundSize: cover` atrás de `.map-thumb-img` para não vazar borda cortada atrás da miniatura `contain`.
- Recalcula a paginação automaticamente em `resize`, `orientationchange` e troca de modo de plataforma.

## [v1.0.5] — 2026-11-12

### Revisão Geral e Correções Finais (`v19.21`)
- **Teto de aura para Suporte Ascendido (`updateSupportAuras`)**: torres de suporte Ascendidas (`beacon`, `nanomed`) agora aplicam até `+60%` dano, `+55%` cadência e `+45%` alcance aos aliados (antes o clamp fixo em `0.45`/`0.40`/`0.30` desperdiçava o bônus da Ascensão).
- **Integridade do cofre pós-replay (`stepReplay`)**: chamado `SecurityGuard.syncVault()` ao finalizar o carregamento de partida salva (`loadSave`), prevenindo falso-positivo no primeiro comando após retomar.
- **Blindagem de tabelas de balanceamento**: `BALANCE` e `ASCENSION_BALANCE` congelados em `SecurityGuard.lockDefinitions()`.
- **Paginação mobile estreita**: texto compacto (`PÁG. X/Y · 3 DE 18 MAPAS`) e `overflow-x: auto` em `.map-pagination-bar` para caber sem quebra até em telas de `568px`.
- **Verificador e CI**: atualizado `verificar_projeto.js` (todas as verificações passando) e expandido `.github/workflows/test.yml` para rodar os 10 testes em cada push.
- **Manifest PWA**: atualizada a descrição em `manifest.webmanifest` para `18 cenários táticos`.

## [v1.0.6] — 2026-11-16

### Pacote de Expansão & Balanceamento Estilo Bloons TD 6 (`v19.22`)
1. **Arquitetura Modular & Programação Defensiva (`modules/` + `game.js`)**:
   - Módulos dedicados em `quarentena-z/modules/object-pool.js`, `quarentena-z/modules/btd6-towers.js` e `quarentena-z/modules/btd6-ui.js`.
   - Validação defensiva rigorosa de coordenadas (`Number.isFinite`, `clamp`), limites de mapa, tempos de recarga e saldo de moedas antes de executar qualquer comando (`dispatch`).
2. **Balanceamento, Economia Restrita e Dificuldade**:
   - **Nerf na Torre de Gelo (`ice`)**: custo base `280 → 310`, lentidão base `36% → 28%` (`1,7s → 1,35s`), redução de `freezeT`/`slow` em todas as linhas e aumento de ~22% no custo dos upgrades.
   - **Nerf no Protocolo de Ascensão (`ASCENSION_BALANCE`)**: custos de fusão aumentados (`3500` a `6800` moedas) e multiplicadores de dano base reduzidos (`×2,00` a `×2,38`) para preservar o desafio estratégico.
   - **Economia Restrita**: bônus de fim de onda reduzido (`waveBonusBase: 48 → 36`, `waveBonusPer: 8 → 6`) e recompensa por abate reduzida em ~18%.
   - **Fortalecimento das Hordas & Boss de Alta Velocidade (`speedboss`)**: maior escalonamento de vida (`hpMult`), velocidade (`spdMult`) e armadura progressiva nas 40 ondas, além do novo chefe mutante **PREDADOR VELOZ** (`speedboss`), resistente a lentidão comum (`slowResist: 85%`) e vulnerável a **Atordoamento (`stunZ`)** e **Portal Tático**.
3. **4 Novas Torres e Habilidades Estilo BTD6 (Total: 26 Torres)**:
   - **Metralhadora Direcional (`dartgun`)**: mira travada em um ponto fixo do mapa (`🎯 Mudar Ponto de Mira`), disparando continuamente naquela linha de tiro.
   - **Domador Jurássico (`dino`)**: comanda um **Dinossauro** em combate direto na pista, invoca aliados terrestres e possui a habilidade ativa *Investida Jurássica*.
   - **Usina de Minas (`minefactory`) + Minas com Atordoamento**: lança minas terrestres acumuláveis na pista que explodem e aplicam **stun (`stunZ`)** em hordas e chefes velozes.
   - **Torre de Portal Tático (`portal`)**: dispara pulsos dimensionais e possui a habilidade ativa *Portal Tático*, abrindo um portal de entrada no alcance e um portal de saída configurável na pista (`🌀 Definir Saída do Portal`) que recua os zumbis.
4. **UI/UX Estilo BTD6, Camadas de Canvas e Performance**:
   - **Painel de Inspeção da Torre (`#towerPanel`)**: exibe retrato com **Skin Dinâmica por Upgrade**, contador de abates (`☠ abates`), seletor de alvo prioritário e as **3 linhas de evolução** com indicadores visuais (`● ● ● ○ ○`).
   - **Loja Lateral Compacta (`.compact-tcard`)**: exibe ícone, atalho, nome compacto e preço, com descrições completas em tooltips flutuantes leves.
   - **Barra de Habilidades Rápidas (`#quickAbilityBar`)**: botões de acesso rápido no rodapé com indicador visual de tempo de recarga.
   - **Medalhas nos 18 Mapas (`.map-medals`)**: insígnias visuais nas dificuldades Fácil (`🥉`), Normal (`🥈`), Difícil (`🥇`) e Apocalipse (`☣`).
   - **Canvas de Fundo em Camada Separada (`#bgCanvas`) & Obstáculos Destrutíveis**: cenário enriquecido (incluindo o *Metrô Subterrâneo*) e obstáculos destrutíveis mediante pagamento em moedas (`clearObs`).
   - **Object Pooling Completo**: reuso de memória para projéteis (`_projPool`), minas (`_minePool`), aliados (`_allyPool`), zumbis (`_zombiePool`), partículas (`_partPool`) e anéis (`_ringPool`), mais atualização inteligente do DOM (`UI.cache`).

