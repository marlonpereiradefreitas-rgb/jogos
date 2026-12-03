# ☣️ QUARENTENA Z — EDIÇÃO ROBLOX 3D (LUAU)
**Guia Completo de Importação, Execução e Publicação no Roblox Studio**

Todos os sistemas, modelos 3D, arena, trilhos, barreiras de linha de visão (`Workspace:Raycast`), 22 torres (com evolução visual 3D T1..T5 + Ascendidas), 21 classes de infectados, Dinossauro Cibernético 3D e a interface `ScreenGui` responsiva (PC & Mobile) são **gerados 100% proceduralmente via Luau**. Você não precisa importar nenhum modelo externo ou MeshId!

---

## 📁 1. Estrutura de Pastas Criada (`QuarentenaZ_Roblox/`)

```text
QuarentenaZ_Roblox/
├── default.project.json                                   (Opcional: Projeto Rojo)
├── GUIA_ROBLOX_STUDIO.md                                  (Este guia passo a passo)
├── ReplicatedStorage/
│   ├── GameConfig.lua                                     [ModuleScript]
│   ├── ProceduralBuilder3D.lua                            [ModuleScript]
│   └── LineOfSight3D.lua                                  [ModuleScript]
├── ServerScriptService/
│   ├── DataAndLeaderboardService.server.lua               [Script]
│   └── GameServer.server.lua                              [Script]
├── StarterPlayer/
│   └── StarterPlayerScripts/
│       └── TacticalClient.client.lua                      [LocalScript]
└── StarterGui/
    └── QuarentenaZ_UI.client.lua                          [LocalScript]
```

---

## 🛠️ 2. Passo a Passo para Montar no Roblox Studio (2 Minutos)

1. Abra o **Roblox Studio** e crie um novo projeto **Baseplate** (ou **Empty Baseplate**).
2. Na janela **Explorer** (à direita do Roblox Studio), crie os scripts abaixo exatamente com os tipos e nomes indicados:

### Passo A — `ReplicatedStorage` (3 `ModuleScripts`)
1. Clique no `+` ao lado de **`ReplicatedStorage`** e adicione um **`ModuleScript`**:
   - Renomeie para **`GameConfig`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/ReplicatedStorage/GameConfig.lua`.
2. Clique no `+` ao lado de **`ReplicatedStorage`** e adicione um **`ModuleScript`**:
   - Renomeie para **`ProceduralBuilder3D`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/ReplicatedStorage/ProceduralBuilder3D.lua`.
3. Clique no `+` ao lado de **`ReplicatedStorage`** e adicione um **`ModuleScript`**:
   - Renomeie para **`LineOfSight3D`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/ReplicatedStorage/LineOfSight3D.lua`.

### Passo B — `ServerScriptService` (2 `Scripts` de Servidor)
1. Clique no `+` ao lado de **`ServerScriptService`** e adicione um **`Script`**:
   - Renomeie para **`DataAndLeaderboardService`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/ServerScriptService/DataAndLeaderboardService.server.lua`.
2. Clique no `+` ao lado de **`ServerScriptService`** e adicione um **`Script`**:
   - Renomeie para **`GameServer`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/ServerScriptService/GameServer.server.lua`.

### Passo C — `StarterPlayer > StarterPlayerScripts` (1 `LocalScript`)
1. Expanda **`StarterPlayer`**, clique no `+` ao lado de **`StarterPlayerScripts`** e adicione um **`LocalScript`**:
   - Renomeie para **`TacticalClient`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/StarterPlayer/StarterPlayerScripts/TacticalClient.client.lua`.

### Passo D — `StarterGui` (1 `LocalScript`)
1. Clique no `+` ao lado de **`StarterGui`** e adicione um **`LocalScript`**:
   - Renomeie para **`QuarentenaZ_UI`**
   - Cole todo o conteúdo de `QuarentenaZ_Roblox/StarterGui/QuarentenaZ_UI.client.lua`.

---

## 🔐 3. Ativando o DataStore, Top Global e Salas Privadas Co-op

Para que o salvamento em nuvem (`DataStoreService`), o Placar Top Global em tempo real (`OrderedDataStore`) e as Salas Privadas com código (`MemoryStoreService`) funcionem no Studio:
1. Vá no menu superior do Roblox Studio: **File (Arquivo) > Game Settings (Configurações do Jogo)**.
2. Se o jogo ainda não estiver salvo na nuvem, clique em **Save to Roblox**.
3. Na aba **Security (Segurança)**, ative a opção:
   - ✅ **Enable Studio Access to API Services** (Permitir Acesso do Studio aos Serviços de API).
4. Clique em **Save**. *(Nota: Mesmo se você testar antes de ativar essa opção, os scripts possuem fallback automático em memória e não geram erro!)*

---

## 🎮 4. Testando e Publicando (PC & Mobile)

- **Para Jogar Agora:** Aperte **F5 (Play)** no Roblox Studio. O servidor construirá imediatamente a arena 3D do **Metrô Subterrâneo**, os trilhos, a **Base Alfa 3D**, os vagões/pilares de bloqueio de visão e a interface Sci-Fi completa!
- **Para Simular Celular (Mobile Touch + Finger Offset):** No Roblox Studio, clique na aba **Test > Device (Emulador)**, escolha **iPhone 14 Pro / Samsung Galaxy** em modo **Landscape (Horizontal)** e arraste uma torre da loja para ver o **Finger Offset (`-58px` acima do dedo)**, o anel 3D de alcance e a zona de sombra 3D do Sniper!
- **Para Publicar no Roblox:** Vá em **File > Publish to Roblox** para disponibilizar o jogo para PC, Mobile (iOS/Android) e Console.
