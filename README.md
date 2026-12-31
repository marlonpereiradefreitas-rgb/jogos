<p align="center">
  <img src="quarentena-z/docs/images/banner.jpg" alt="Quarentena Z - Tower Defense de zumbis" width="100%">
</p>

<h1 align="center">Quarentena Z</h1>

<p align="center">
  <b>Tower defense de sobrevivência contra hordas de infectados.</b><br>
  26 torres especializadas · 3 linhas de evolução · 18 zonas de operação · Co-op de 2 a 4 jogadores · Funciona no PC, no celular e como app instalável.
</p>

<p align="center">
  <a href="https://marlonpereiradefreitas-rgb.github.io/jogos/"><b>▶ JOGAR AGORA NO NAVEGADOR</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/marlonpereiradefreitas-rgb/jogos/releases/latest"><b>⬇ BAIXAR PARA WINDOWS</b></a>
</p>

---

## 🎮 Como jogar

| Plataforma | Como começar |
|---|---|
| **PC (Windows, Mac, Linux)** | Abra o [link do jogo](https://marlonpereiradefreitas-rgb.github.io/jogos/) no navegador ou baixe o instalador para Windows na [página de releases](https://github.com/marlonpereiradefreitas-rgb/jogos/releases/latest). |
| **Celular (Android e iOS)** | Abra o link no navegador e toque em **📲 INSTALAR JOGO** no menu inicial (no iOS: *Compartilhar → Adicionar à Tela de Início*). Use o aparelho na **horizontal**. |
| **Co-op 2–4 jogadores** | Em **Modo Cooperativo**, crie uma sala com código ou entre em uma sala existente. |

### Downloads da versão 1.0.28
- **Instalador Windows (.exe):** [Quarentena.Z.Setup.1.0.28.exe](https://github.com/marlonpereiradefreitas-rgb/jogos/releases/download/v1.0.28/Quarentena.Z.Setup.1.0.28.exe)
- **Versão portátil Windows (.exe):** [Quarentena.Z.1.0.28.exe](https://github.com/marlonpereiradefreitas-rgb/jogos/releases/download/v1.0.28/Quarentena.Z.1.0.28.exe)
- Sempre a última versão: [releases/latest](https://github.com/marlonpereiradefreitas-rgb/jogos/releases/latest)

---

## ✨ Novidades da v1.0.28

- **📱 Menu no celular corrigido:** a HUD e os botões da partida não aparecem mais por cima do menu inicial.
- **📱 Menu compacto para celular deitado:** títulos legíveis, sem sobreposição e sem cortes, mesmo em telas de 667×375.
- **📱 Dicas da partida abaixo da HUD:** as mensagens não ficam mais escondidas atrás dos botões do topo.
- **⚔️ Sequência de Abates:** abates seguidos em até 3 segundos encadeiam uma sequência; a cada 5 abates, a base paga um bônus em moedas.
- **🛡️ Onda Impecável:** concluir uma onda sem perder vida da base rende +25% no bônus da onda.

Histórico completo em [quarentena-z/CHANGELOG.md](quarentena-z/CHANGELOG.md).

---

## 🕹️ Controles

### PC (teclado e mouse)
| Tecla | Ação |
|---|---|
| Clique | Construir torre / selecionar torre |
| `Espaço` | Pausar / continuar |
| `N` | Enviar a próxima onda |
| `F` | Alternar velocidade `1x` / `2x` / `3x` |
| `Z` · `X` · `C` | Chamadas táticas: Napalm · Overclock · Barricada |
| `F3` | Medidor de FPS |
| `Esc` | Cancelar ação / fechar painel |

### Celular (toque)
- Toque em uma torre na gaveta **TORRES** e depois no mapa para construir.
- Toque em uma torre construída para abrir o painel de melhorias (3 caminhos de evolução).
- Use os botões inferiores para **Iniciar onda**, **Velocidade**, **Pausar** e **Reiniciar**.

---

## 🧱 O que tem no jogo

- **26 torres** em 6 níveis (base, 5 tiers e Paragon), com 3 linhas de upgrade cada.
- **Protocolo de Ascensão**: combine 3 torres idênticas no nível máximo para despertar uma unidade superior.
- **Inimigos variados**: camuflados, voadores, blindados, curandeiros, explosivos, gigantes e chefes.
- **Clima dinâmico** que altera as ondas (tempestade EMP, chuva ácida, nevasca, névoa tóxica).
- **Laboratório Alfa**: pesquisa permanente de vantagens com Biocélulas.
- **Bestiário e 3 Comandantes** desbloqueáveis até o nível 15.
- **50 conquistas** e ranking global.
- **Modo Co-op 2–4 jogadores** com salas por código, doações e divisão de setores.

---

## 🖥️ Rodar localmente

Requisitos: **Node.js 18+**.

```bash
# clonar
git clone https://github.com/marlonpereiradefreitas-rgb/jogos.git
cd jogos

# iniciar o servidor (com multiplayer e Co-op)
npm start
# abra http://localhost:3000/
```

Para jogar só no navegador, sem servidor, abra `quarentena-z/index.html` ou sirva a pasta `quarentena-z/` com qualquer servidor estático.

### Testes
```bash
npm test
```
A suíte completa roda na CI do GitHub (`.github/workflows/test.yml`) a cada push. Os testes de mecânica usam um harness próprio, sem navegador.

---

## 📂 Estrutura

| Caminho | Conteúdo |
|---|---|
| `quarentena-z/index.html`, `style.css`, `theme-v19.css` | Interface e layout |
| `quarentena-z/game.js` | Simulação, torres, ondas, mecânicas e renderização |
| `quarentena-z/modules/` | Co-op, multiplayer, torres BTD6 e cofre de segurança |
| `quarentena-z/server.js` | Servidor do Co-op e APIs |
| `quarentena-z/electron/` | Versão desktop (Windows) |
| `quarentena-z/tools/` | Testes automatizados |
| `.github/workflows/` | Publicação no GitHub Pages, testes e release do instalador |

Documentação completa: [README do projeto](quarentena-z/README.md) · [História (LORE)](quarentena-z/LORE.md) · [Changelog](quarentena-z/CHANGELOG.md) · [Segurança](quarentena-z/SECURITY.md)

---

## 📖 Lore

A Febre Pálida escapou dos laboratórios subterrâneos da Corporação Aurora e isolou o Vale Cinzento. Sem exército, os sobreviventes transformaram oficinas e tecnologia improvisada em torres de contenção. A história completa está em [quarentena-z/LORE.md](quarentena-z/LORE.md).

---

## 🖼️ Capturas

| Menu inicial (PC) | Batalha (PC) |
|---|---|
| ![Menu Inicial](quarentena-z/docs/images/desktop-menu.png) | ![Batalha](quarentena-z/docs/images/desktop-batalha.png) |

| Menu inicial (celular, paisagem) | Partida (celular, paisagem) |
|---|---|
| ![Menu no celular](quarentena-z/docs/images/mobile-menu.png) | ![Partida no celular](quarentena-z/docs/images/mobile-partida.png) |

---

## Licença

MIT. Veja [LICENSE](LICENSE).
