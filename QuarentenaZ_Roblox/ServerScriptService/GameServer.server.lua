--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — SERVIDOR AUTORITATIVO DE COMBATE 3D (FILTERINGENABLED)
-- Local no Roblox Studio: ServerScriptService > GameServer (Script)
-- Responsável por:
--  1. Simulação Autoritativa (60 Hz) de Ondas, Infectados 3D, Torres e Economia
--  2. Validação Estrita de Propriedade de Torres no Co-op (P2 não altera torre do P1)
--  3. Evolução Visual 3D Dinâmica nas 3 Linhas + Protocolo de Ascensão Solo & Co-op
--  4. Mecânicas Especiais: Laser Direcional, Dinossauro Cibernético 3D, Minas com Stun e Portal 3D
--  5. Bloqueio de Linha de Visão 3D (Workspace:Raycast) e Demolição de Barreiras
--  6. Doação de Moedas por Porcentagem (25%, 50%, 100%), Pings 3D, Suprimentos e Clima
-- ============================================================================

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))
local ProceduralBuilder3D = require(ReplicatedStorage:WaitForChild("ProceduralBuilder3D"))
local LineOfSight3D = require(ReplicatedStorage:WaitForChild("LineOfSight3D"))

-- Inicializa Remotes de Combate
local remotesFolder = ReplicatedStorage:WaitForChild("QuarentenaZ_Remotes") :: Folder

local function ensureRemoteEvent(name: string): RemoteEvent
	local ev = remotesFolder:FindFirstChild(name)
	if not ev then
		ev = Instance.new("RemoteEvent")
		ev.Name = name
		ev.Parent = remotesFolder
	end
	return ev :: RemoteEvent
end

local CombatActionEvent = ensureRemoteEvent("CombatActionEvent")
local StateSyncEvent = ensureRemoteEvent("StateSyncEvent")
local VfxEvent = ensureRemoteEvent("VfxEvent")

-- Estado Autoritativo da Partida
local MatchState = {
	MapId = "metro",
	Difficulty = "normal",
	Mode = "solo", -- "solo" ou "coop"
	Division = "sectors", -- "sectors" ou "free"
	BaseLife = GameConfig.Match.BaseLife,
	MaxBaseLife = GameConfig.Match.BaseLife,
	Wave = 0,
	WaveActive = false,
	GameOver = false,
	Victory = false,
	GameSpeed = 1, -- 1x, 2x ou 3x
	AutoWave = false,
	ActiveWeather = nil :: string?,
	PlayerCoins = {} :: { [number]: number },
	PlayerSlots = {} :: { [number]: number },
	PlayerKills = {} :: { [number]: number },
}

local ArenaFolder: Folder? = nil
local ActiveTowers: { [string]: { [string]: any } } = {}
local ActiveZombies: { [string]: { [string]: any } } = {}
local ActiveMines: { { [string]: any } } = {}
local ActiveSupplyCrates: { [string]: { [string]: any } } = {}
local SpawnQueue: { { [string]: any } } = {}
local SpawnTimer = 0
local NextIdCounter = 0
local SupplyDropTimer = 28
local SyncAccumulator = 0
local ActionRateLimiter: { [number]: number } = {}

local function nextUid(prefix: string): string
	NextIdCounter += 1
	return prefix .. "_" .. tostring(NextIdCounter)
end

local function getPlayerProfile(player: Player): { [string]: any }
	if _G.QuarentenaZ_GetProfile then
		return _G.QuarentenaZ_GetProfile(player)
	end
	return {
		ActiveCommander = "vance",
		CommanderXp = { vance = 0, helena = 0, kael = 0 },
		DoctrinePerks = {},
	}
end

local function getDoctrineBonus(player: Player, perkKey: string): number
	local prof = getPlayerProfile(player)
	local lv = (prof.DoctrinePerks and prof.DoctrinePerks[perkKey]) or 0
	local def = GameConfig.DoctrinePerks[perkKey]
	if not def then
		return 0
	end
	return lv * def.BonusPerLevel
end

local function getCommanderBonus(player: Player)
	local prof = getPlayerProfile(player)
	local cmdId = prof.ActiveCommander or "vance"
	local xp = (prof.CommanderXp and prof.CommanderXp[cmdId]) or 0
	return GameConfig.GetCommanderBonuses(cmdId, xp)
end

-- ============================================================================
-- 1. SINCRONIZAÇÃO DE ESTADO COM OS CLIENTES
-- ============================================================================
local function updateBaseAlfaBillboard()
	if not ArenaFolder then
		return
	end
	local baseModel = ArenaFolder:FindFirstChild("BaseAlfa")
	if not baseModel then
		return
	end
	local core = baseModel:FindFirstChild("BunkerCore")
	if not core then
		return
	end
	local gui = core:FindFirstChild("BaseHealthGui")
	if not gui then
		return
	end
	local bg = gui:FindFirstChild("Bg")
	if not bg then
		return
	end
	local fill = bg:FindFirstChild("Fill") :: Frame?
	local title = bg:FindFirstChild("Title") :: TextLabel?
	local ratio = math.clamp(MatchState.BaseLife / math.max(1, MatchState.MaxBaseLife), 0, 1)
	if fill then
		fill.Size = UDim2.fromScale(ratio, 1)
		fill.BackgroundColor3 = if ratio > 0.5
			then Color3.fromRGB(16, 185, 129)
			elseif ratio > 0.25 then Color3.fromRGB(245, 158, 11)
			else Color3.fromRGB(239, 68, 68)
	end
	if title then
		title.Text = string.format("🛡 BASE ALFA: %d / %d", math.max(0, MatchState.BaseLife), MatchState.MaxBaseLife)
	end
end

local function broadcastMatchSnapshot()
	local towersSummary = {}
	for id, t in pairs(ActiveTowers) do
		towersSummary[id] = {
			Id = t.Id,
			Key = t.Key,
			OwnerUserId = t.OwnerUserId,
			OwnerName = t.OwnerName,
			OwnerSlot = t.OwnerSlot,
			Position = t.Position,
			PathLevels = t.PathLevels,
			IsParagon = t.IsParagon,
			Priority = t.Priority,
			TotalSpent = t.TotalSpent,
			Kills = t.Kills,
			Range = t.Stats.Range,
			Damage = t.Stats.Damage,
			Rate = t.Stats.Rate,
			AbilityCooldown = math.ceil(t.AbilityCooldown),
			AimPoint = t.AimPoint,
			PortalExit = t.PortalExit,
		}
	end

	local playersList = {}
	for _, plr in ipairs(Players:GetPlayers()) do
		table.insert(playersList, {
			UserId = plr.UserId,
			DisplayName = plr.DisplayName,
			Slot = MatchState.PlayerSlots[plr.UserId] or 1,
			Coins = math.floor(MatchState.PlayerCoins[plr.UserId] or 0),
			Kills = MatchState.PlayerKills[plr.UserId] or 0,
		})
	end

	local zombieCount = #SpawnQueue
	for _ in pairs(ActiveZombies) do
		zombieCount += 1
	end

	StateSyncEvent:FireAllClients({
		MapId = MatchState.MapId,
		Difficulty = MatchState.Difficulty,
		Mode = MatchState.Mode,
		Division = MatchState.Division,
		BaseLife = MatchState.BaseLife,
		MaxBaseLife = MatchState.MaxBaseLife,
		Wave = MatchState.Wave,
		WaveActive = MatchState.WaveActive,
		RemainingZombies = zombieCount,
		GameSpeed = MatchState.GameSpeed,
		AutoWave = MatchState.AutoWave,
		ActiveWeather = MatchState.ActiveWeather,
		GameOver = MatchState.GameOver,
		Victory = MatchState.Victory,
		Players = playersList,
		Towers = towersSummary,
	})
end

-- ============================================================================
-- 2. INICIALIZAÇÃO E REINÍCIO DA ARENA 3D
-- ============================================================================
local function bindBarrierAndCrateClicks()
	if not ArenaFolder then
		return
	end
	local barriersFolder = ArenaFolder:FindFirstChild("Barriers")
	if barriersFolder then
		for _, bar in ipairs(barriersFolder:GetChildren()) do
			local cd = bar:FindFirstChildOfClass("ClickDetector")
			if cd then
				cd.MouseClick:Connect(function(plr: Player)
					local cost = tonumber(bar:GetAttribute("DemolishCost")) or 240
					local coins = MatchState.PlayerCoins[plr.UserId] or 0
					if coins < cost then
						VfxEvent:FireClient(plr, "Toast", { Text = "Moedas insuficientes para demolir ($" .. tostring(cost) .. ").", Kind = "bad" })
						return
					end
					MatchState.PlayerCoins[plr.UserId] = coins - cost
					local pos = (bar :: BasePart).Position
					local bName = tostring(bar:GetAttribute("BarrierName") or "Barreira")
					bar:Destroy()
					VfxEvent:FireAllClients("Explosion3D", { Position = pos, Radius = 14, Color = Color3.fromRGB(251, 146, 60) })
					VfxEvent:FireAllClients("Toast", { Text = "💥 " .. plr.DisplayName .. " demoliu " .. bName .. " (Linha de Visão liberada!)", Kind = "good" })
					broadcastMatchSnapshot()
				end)
			end
		end
	end
end

local function spawnAirSupplyCrate()
	if not ArenaFolder or not MatchState.WaveActive then
		return
	end
	local fxFolder = ArenaFolder:FindFirstChild("Effects") :: Folder?
	if not fxFolder then
		return
	end
	local crateId = nextUid("Crate")
	local pos = Vector3.new(math.random(-85, 85), 2, math.random(-50, 50))
	local cratePart = ProceduralBuilder3D.BuildSupplyCrate3D(pos, crateId, fxFolder)
	ActiveSupplyCrates[crateId] = { Part = cratePart, SpawnedAt = os.clock() }

	local cd = cratePart:FindFirstChildOfClass("ClickDetector")
	if cd then
		cd.MouseClick:Connect(function(plr: Player)
			if not ActiveSupplyCrates[crateId] then
				return
			end
			ActiveSupplyCrates[crateId] = nil
			local reward = 240
			MatchState.PlayerCoins[plr.UserId] = (MatchState.PlayerCoins[plr.UserId] or 0) + reward
			MatchState.BaseLife = math.min(MatchState.MaxBaseLife, MatchState.BaseLife + 3)
			updateBaseAlfaBillboard()
			VfxEvent:FireAllClients("FloatingText", {
				Position = cratePart.Position + Vector3.new(0, 3, 0),
				Text = "+$" .. tostring(reward) .. " SUPRIMENTO!",
				Color = Color3.fromRGB(250, 204, 21),
			})
			cratePart:Destroy()
			broadcastMatchSnapshot()
		end)
	end
end

local function resetMatch(mapId: string?, diffKey: string?, modeKey: string?, divisionMode: string?)
	MatchState.MapId = if mapId and GameConfig.Maps[mapId] then mapId else "metro"
	MatchState.Difficulty = if diffKey and GameConfig.Difficulties[diffKey] then diffKey else "normal"
	MatchState.Mode = if modeKey == "coop" then "coop" else "solo"
	MatchState.Division = if divisionMode == "free" then "free" else "sectors"

	local diffDef = GameConfig.Difficulties[MatchState.Difficulty]
	local activePlayers = Players:GetPlayers()
	if #activePlayers > 1 then
		MatchState.Mode = "coop"
	end

	table.clear(ActiveTowers)
	table.clear(ActiveZombies)
	table.clear(ActiveMines)
	table.clear(ActiveSupplyCrates)
	table.clear(SpawnQueue)

	local maxBonusLife = 0
	for idx, plr in ipairs(activePlayers) do
		MatchState.PlayerSlots[plr.UserId] = idx
		local cmdBonus = getCommanderBonus(plr)
		local docCoins = getDoctrineBonus(plr, "initial_coins")
		local docLife = getDoctrineBonus(plr, "base_armor")
		maxBonusLife = math.max(maxBonusLife, cmdBonus.BaseLifeBonus + docLife)
		MatchState.PlayerCoins[plr.UserId] = diffDef.StartMoney + cmdBonus.StartMoneyBonus + docCoins
		MatchState.PlayerKills[plr.UserId] = 0
	end

	MatchState.MaxBaseLife = GameConfig.Match.BaseLife + maxBonusLife
	MatchState.BaseLife = MatchState.MaxBaseLife
	MatchState.Wave = 0
	MatchState.WaveActive = false
	MatchState.GameOver = false
	MatchState.Victory = false
	MatchState.GameSpeed = 1
	MatchState.ActiveWeather = nil

	ArenaFolder = ProceduralBuilder3D.BuildArena3D(MatchState.MapId, #activePlayers, MatchState.Division)
	bindBarrierAndCrateClicks()
	updateBaseAlfaBillboard()
	broadcastMatchSnapshot()
end

_G.QuarentenaZ_StartMatchFromLobby = function(room: { [string]: any })
	resetMatch(room.MapId, room.Difficulty, "coop", room.Division)
end

-- ============================================================================
-- 3. CÁLCULO DE ATRIBUTOS E VALIDAÇÃO DE CONSTRUÇÃO 3D
-- ============================================================================
local function recalculateTowerStats(tower: { [string]: any }, ownerPlayer: Player?)
	local def = GameConfig.Towers[tower.Key]
	local stats = {
		Damage = def.Damage,
		Rate = def.Rate,
		Range = def.Range,
		Pierce = def.Pierce or 1,
		ArmorPen = def.ArmorPen or 0,
		CritChance = def.CritChance or 0,
		CritMult = def.CritMult or 2.2,
		BigMult = def.BigMult or 1.0,
		SplashRadius = def.SplashRadius or 0,
		BurnDps = def.BurnDps or 0,
		BurnDuration = def.BurnDuration or 0,
		PoisonDps = def.PoisonDps or 0,
		PoisonDuration = def.PoisonDuration or 0,
		SlowFactor = def.SlowFactor or 0,
		SlowDuration = def.SlowDuration or 0,
		FreezeChance = def.FreezeChance or 0,
		FreezeDuration = def.FreezeDuration or 0,
		StunDuration = def.StunDuration or 0,
		ChainCount = def.ChainCount or 0,
		IncomePerTick = def.IncomePerTick or 0,
		DetectCamo = def.DetectCamo == true,
		CanAir = def.CanAir == true,
		IgnoreLoS = not def.LineOfSightBlocked,
	}

	-- Aplica as 3 linhas de evolução
	for pathIdx = 1, 3 do
		local lv = tower.PathLevels[pathIdx] or 0
		local pathDef = GameConfig.UpgradePaths[pathIdx]
		if pathDef then
			for t = 1, lv do
				local u = pathDef.Tiers[t]
				if u then
					if u.DmgMult then stats.Damage *= u.DmgMult end
					if u.RateMult then stats.Rate *= u.RateMult end
					if u.RangeMult then stats.Range *= u.RangeMult end
					if u.PierceAdd then stats.Pierce += u.PierceAdd end
					if u.ArmorPenAdd then stats.ArmorPen = math.min(1, stats.ArmorPen + u.ArmorPenAdd) end
					if u.CritAdd then stats.CritChance = math.min(0.85, stats.CritChance + u.CritAdd) end
					if u.BigMultAdd then stats.BigMult += u.BigMultAdd end
					if u.GrantCamo then stats.DetectCamo = true end
					if u.GrantAir then stats.CanAir = true end
					if u.IgnoreLoS then stats.IgnoreLoS = true end
				end
			end
		end
	end

	-- Nerf equilibrado na Torre de Gelo (máximo de 48% de lentidão para não travar chefes permanentemente)
	if tower.Key == "ice" then
		stats.SlowFactor = math.min(0.48, stats.SlowFactor + (tower.PathLevels[1] or 0) * 0.04)
	end

	-- Bônus de Comandante e Doutrina Tática do Dono
	if ownerPlayer then
		local cmd = getCommanderBonus(ownerPlayer)
		stats.Range *= (cmd.GlobalRangeMult + getDoctrineBonus(ownerPlayer, "tower_range"))
		stats.CritChance += getDoctrineBonus(ownerPlayer, "crit_chance")

		if def.DamageType == "Physical" or def.DamageType == "Explosive" then
			stats.Damage *= cmd.BallisticDamageMult
		elseif def.DamageType == "Fire" or def.DamageType == "Ice" or def.DamageType == "Electric" or def.DamageType == "Poison" then
			stats.Damage *= (cmd.ElementalDamageMult + getDoctrineBonus(ownerPlayer, "elemental_combo"))
		end
		if tower.Key == "sniper" or tower.Key == "dino" or tower.Key == "dartgun" or tower.Key == "portal" then
			stats.Damage *= cmd.SpecOpsDamageMult
		end
	end

	-- Eventos Climáticos Ativos
	if MatchState.ActiveWeather == "emp_storm" and (def.DamageType == "Electric" or tower.Key == "minefactory") then
		stats.Damage *= 1.35
	elseif MatchState.ActiveWeather == "toxic_fog" then
		if tower.Key == "sniper" or tower.Key == "radar" then
			stats.CritChance += 0.25
		elseif not stats.DetectCamo then
			stats.Range *= 0.90
		end
	end

	-- Protocolo de Ascensão (Paragon)
	if tower.IsParagon then
		stats.Damage *= GameConfig.Match.ParagonDamageMultiplier
		stats.Rate *= GameConfig.Match.ParagonRateMultiplier
		stats.Range *= 1.25
		stats.Pierce += 6
		stats.DetectCamo = true
		stats.CanAir = true
		stats.IgnoreLoS = true
	end

	tower.Stats = stats
end

local function isPointValidForPlacement(player: Player, pos: Vector3): (boolean, string?)
	if math.abs(pos.X) > 118 or math.abs(pos.Z) > 76 then
		return false, "Fora dos limites da arena."
	end

	local mapDef = GameConfig.Maps[MatchState.MapId] or GameConfig.Maps.metro
	local wps = mapDef.Waypoints

	-- 1. Distância mínima da pista / trilhos
	for i = 1, #wps - 1 do
		local a = Vector3.new(wps[i].X, 2, wps[i].Z)
		local b = Vector3.new(wps[i + 1].X, 2, wps[i + 1].Z)
		local ab = b - a
		local t = math.clamp((Vector3.new(pos.X, 2, pos.Z) - a):Dot(ab) / math.max(0.01, ab:Dot(ab)), 0, 1)
		local closest = a + ab * t
		if (Vector3.new(pos.X, 2, pos.Z) - closest).Magnitude < 7.2 then
			return false, "Não é permitido construir sobre os trilhos/pista."
		end
	end

	-- 2. Distância de barreiras físicas ativas
	if ArenaFolder then
		local barriersFolder = ArenaFolder:FindFirstChild("Barriers")
		if barriersFolder then
			for _, bar in ipairs(barriersFolder:GetChildren()) do
				if bar:IsA("BasePart") then
					local bPos = Vector3.new(bar.Position.X, 2, bar.Position.Z)
					local radius = math.max(bar.Size.X, bar.Size.Z) * 0.5 + 3.0
					if (Vector3.new(pos.X, 2, pos.Z) - bPos).Magnitude < radius then
						return false, "Local bloqueado por barreira física (demolir primeiro)."
					end
				end
			end
		end
	end

	-- 3. Distância de outras torres
	for _, other in pairs(ActiveTowers) do
		if (Vector3.new(pos.X, 2, pos.Z) - Vector3.new(other.Position.X, 2, other.Position.Z)).Magnitude < 5.6 then
			return false, "Muito próximo de outra torre."
		end
	end

	-- 4. Validação de Setor Co-op quando em modo Setores Divididos
	local activePlayers = Players:GetPlayers()
	if #activePlayers > 1 and MatchState.Division == "sectors" then
		local mySlot = MatchState.PlayerSlots[player.UserId] or 1
		local sliceW = 230 / #activePlayers
		local sectorIndex = math.clamp(1 + math.floor((pos.X - (-115)) / sliceW), 1, #activePlayers)
		if sectorIndex ~= mySlot then
			return false, string.format("Fora do seu setor tático (Setor P%d pertence a outro aliado).", sectorIndex)
		end
	end

	return true, nil
end

local function rebuildTowerVisualModel(tower: { [string]: any })
	if tower.Model then
		tower.Model:Destroy()
	end
	if not ArenaFolder then
		return
	end
	local towersFolder = ArenaFolder:FindFirstChild("Towers")
	if not towersFolder then
		return
	end

	local newModel = ProceduralBuilder3D.BuildTowerModel3D(
		tower.Key,
		tower.PathLevels,
		tower.IsParagon,
		tower.OwnerSlot
	)
	newModel:PivotTo(CFrame.new(tower.Position.X, 2, tower.Position.Z))
	newModel:SetAttribute("TowerId", tower.Id)
	newModel:SetAttribute("OwnerUserId", tower.OwnerUserId)
	newModel.Parent = towersFolder
	tower.Model = newModel

	-- Se for o Domador Jurássico (dino), constrói/atualiza também o Dinossauro Cibernético 3D
	if tower.Key == "dino" then
		if tower.DinoModel then
			tower.DinoModel:Destroy()
		end
		local maxTier = math.max(tower.PathLevels[1], tower.PathLevels[2], tower.PathLevels[3])
		local dinoModel = ProceduralBuilder3D.BuildCyberDino3D(maxTier, tower.IsParagon)
		dinoModel:PivotTo(CFrame.new(tower.DinoPos or (tower.Position + Vector3.new(0, 0, 8))))
		dinoModel.Parent = towersFolder
		tower.DinoModel = dinoModel
	end
end

-- ============================================================================
-- 4. AÇÕES DE COMBATE DO CLIENTE (COM RATE-LIMITING E PROTEÇÃO DE PROPRIEDADE)
-- ============================================================================
CombatActionEvent.OnServerEvent:Connect(function(player: Player, action: any, payload: any)
	if type(action) ~= "string" then
		return
	end
	local now = os.clock()
	if now - (ActionRateLimiter[player.UserId] or 0) < 0.06 then
		return
	end
	ActionRateLimiter[player.UserId] = now

	if MatchState.GameOver and action ~= "RestartMatch" then
		return
	end

	-- 4.1 CONSTRUIR TORRE (Drag & Drop 3D)
	if action == "PlaceTower" and type(payload) == "table" then
		local tKey = tostring(payload.Key or "")
		local pos = payload.Position
		local def = GameConfig.Towers[tKey]
		if not def or typeof(pos) ~= "Vector3" then
			return
		end

		local coins = MatchState.PlayerCoins[player.UserId] or 0
		if coins < def.Cost then
			VfxEvent:FireClient(player, "Toast", { Text = "Moedas insuficientes para construir " .. def.Name, Kind = "bad" })
			return
		end

		local valid, reason = isPointValidForPlacement(player, pos)
		if not valid then
			VfxEvent:FireClient(player, "Toast", { Text = reason or "Posição inválida.", Kind = "bad" })
			return
		end

		MatchState.PlayerCoins[player.UserId] = coins - def.Cost
		local tId = nextUid("Tower")
		local mapDef = GameConfig.Maps[MatchState.MapId] or GameConfig.Maps.metro
		local wps = mapDef.Waypoints

		local tower = {
			Id = tId,
			Key = tKey,
			OwnerUserId = player.UserId,
			OwnerName = player.DisplayName,
			OwnerSlot = MatchState.PlayerSlots[player.UserId] or 1,
			Position = Vector3.new(pos.X, 2, pos.Z),
			PathLevels = { 0, 0, 0 },
			IsParagon = false,
			Priority = "First",
			TotalSpent = def.Cost,
			Kills = 0,
			Cooldown = 0,
			AbilityCooldown = 0,
			AimPoint = Vector3.new(0, 2, 0),
			PortalExit = wps[1] + Vector3.new(12, 0, 0),
			DinoPos = Vector3.new(pos.X, 2, pos.Z + 8),
			DinoPatrolAngle = 0,
			Stats = {},
		}
		recalculateTowerStats(tower, player)
		rebuildTowerVisualModel(tower)
		ActiveTowers[tId] = tower
		broadcastMatchSnapshot()

	-- 4.2 EVOLUIR TORRE (3 LINHAS DE UPGRADE + EVOLUÇÃO DE MODELO 3D)
	elseif action == "UpgradeTower" and type(payload) == "table" then
		local tId = tostring(payload.TowerId or "")
		local pathIdx = tonumber(payload.PathIndex) or 1
		local tower = ActiveTowers[tId]
		if not tower or pathIdx < 1 or pathIdx > 3 then
			return
		end

		-- Blindagem de Propriedade Co-op: Apenas o dono pode aprimorar sua torre!
		if tower.OwnerUserId ~= player.UserId then
			VfxEvent:FireClient(player, "Toast", { Text = "🔒 Apenas " .. tower.OwnerName .. " pode aprimorar esta torre!", Kind = "bad" })
			return
		end
		if tower.IsParagon then
			return
		end

		local curLv = tower.PathLevels[pathIdx] or 0
		if curLv >= 5 then
			return
		end

		local baseDef = GameConfig.Towers[tower.Key]
		local pathDef = GameConfig.UpgradePaths[pathIdx]
		local tierDef = pathDef and pathDef.Tiers[curLv + 1]
		if not tierDef then
			return
		end

		local upCost = math.floor(baseDef.Cost * tierDef.CostMult)
		local coins = MatchState.PlayerCoins[player.UserId] or 0
		if coins < upCost then
			VfxEvent:FireClient(player, "Toast", { Text = "Moedas insuficientes ($" .. tostring(upCost) .. ").", Kind = "bad" })
			return
		end

		MatchState.PlayerCoins[player.UserId] = coins - upCost
		tower.PathLevels[pathIdx] = curLv + 1
		tower.TotalSpent += upCost
		recalculateTowerStats(tower, player)
		rebuildTowerVisualModel(tower) -- Atualiza skin 3D da torre na arena!
		VfxEvent:FireAllClients("UpgradeBurst3D", { Position = tower.Position, Color = pathDef.Accent })
		broadcastMatchSnapshot()

	-- 4.3 PROTOCOLO DE ASCENSÃO (FUSÃO DE 3 TORRES NÍVEL MÁXIMO — SOLO & CO-OP)
	elseif action == "AscendTower" and type(payload) == "string" then
		local tower = ActiveTowers[payload]
		if not tower or tower.OwnerUserId ~= player.UserId or tower.IsParagon then
			return
		end

		local maxLv = math.max(tower.PathLevels[1], tower.PathLevels[2], tower.PathLevels[3])
		if maxLv < 5 then
			VfxEvent:FireClient(player, "Toast", { Text = "A torre principal precisa estar no Tier 5 para Ascender.", Kind = "bad" })
			return
		end

		-- Busca outras 2 torres do mesmo tipo no Tier 5 (suporta Ascensão Cooperativa unindo torres de aliados!)
		local sacrifices = {}
		for otherId, other in pairs(ActiveTowers) do
			if otherId ~= tower.Id and other.Key == tower.Key and not other.IsParagon then
				local oMax = math.max(other.PathLevels[1], other.PathLevels[2], other.PathLevels[3])
				if oMax >= 5 then
					table.insert(sacrifices, other)
					if #sacrifices >= 2 then
						break
					end
				end
			end
		end

		if #sacrifices < 2 then
			VfxEvent:FireClient(player, "Toast", { Text = "São necessárias 3 torres idênticas no Tier 5 na arena para o Protocolo de Ascensão!", Kind = "bad" })
			return
		end

		local ascCost = math.floor(GameConfig.Towers[tower.Key].Cost * 6.5)
		local coins = MatchState.PlayerCoins[player.UserId] or 0
		if coins < ascCost then
			VfxEvent:FireClient(player, "Toast", { Text = "Custo de Ascensão: $" .. tostring(ascCost), Kind = "bad" })
			return
		end

		MatchState.PlayerCoins[player.UserId] = coins - ascCost
		for _, sac in ipairs(sacrifices) do
			if sac.Model then sac.Model:Destroy() end
			if sac.DinoModel then sac.DinoModel:Destroy() end
			ActiveTowers[sac.Id] = nil
		end

		tower.IsParagon = true
		tower.PathLevels = { 5, 5, 5 }
		tower.TotalSpent += ascCost
		recalculateTowerStats(tower, player)
		rebuildTowerVisualModel(tower)
		VfxEvent:FireAllClients("Explosion3D", { Position = tower.Position, Radius = 24, Color = Color3.fromRGB(251, 191, 36) })
		VfxEvent:FireAllClients("Toast", { Text = "⚡ PROTOCOLO DE ASCENSÃO ATIVADO: " .. GameConfig.Towers[tower.Key].Name .. " Ascendida!", Kind = "good" })
		broadcastMatchSnapshot()

	-- 4.4 VENDER TORRE
	elseif action == "SellTower" and type(payload) == "string" then
		local tower = ActiveTowers[payload]
		if not tower then
			return
		end
		if tower.OwnerUserId ~= player.UserId then
			VfxEvent:FireClient(player, "Toast", { Text = "🔒 Apenas o dono pode vender esta torre!", Kind = "bad" })
			return
		end

		local refundRatio = GameConfig.Match.SellRefundRatio + getDoctrineBonus(player, "sell_refund")
		local refund = math.floor(tower.TotalSpent * math.min(0.90, refundRatio))
		MatchState.PlayerCoins[player.UserId] = (MatchState.PlayerCoins[player.UserId] or 0) + refund

		if tower.Model then tower.Model:Destroy() end
		if tower.DinoModel then tower.DinoModel:Destroy() end
		ActiveTowers[payload] = nil
		broadcastMatchSnapshot()

	-- 4.5 ALTERAR PRIORIDADE DE ALVO (First, Last, Strong, Close)
	elseif action == "SetPriority" and type(payload) == "table" then
		local tower = ActiveTowers[tostring(payload.TowerId or "")]
		local prio = tostring(payload.Priority or "")
		if not tower or tower.OwnerUserId ~= player.UserId then
			return
		end
		if GameConfig.Match.PriorityLabels[prio] then
			tower.Priority = prio
			broadcastMatchSnapshot()
		end

	-- 4.6 DEFINIR MIRA 3D DA TORRE DIRECIONAL OU SAÍDA DO PORTAL TÁTICO
	elseif action == "SetTowerTargetPoint" and type(payload) == "table" then
		local tower = ActiveTowers[tostring(payload.TowerId or "")]
		local pt = payload.Point
		if not tower or tower.OwnerUserId ~= player.UserId or typeof(pt) ~= "Vector3" then
			return
		end
		if payload.Kind == "PortalExit" then
			tower.PortalExit = Vector3.new(pt.X, 2, pt.Z)
			VfxEvent:FireClient(player, "Toast", { Text = "🌀 Ponto de saída do Portal Tático atualizado!", Kind = "good" })
		else
			tower.AimPoint = Vector3.new(pt.X, 2, pt.Z)
			VfxEvent:FireClient(player, "Toast", { Text = "🎯 Mira da Metralhadora Direcional travada!", Kind = "good" })
		end
		broadcastMatchSnapshot()

	-- 4.7 ATIVAR HABILIDADE DE TORRE (Portal Tático, Rugido Jurássico, Barragem, Sobrecarga, Entrega Aérea)
	elseif action == "TriggerAbility" and type(payload) == "string" then
		local tower = ActiveTowers[payload]
		if not tower or tower.OwnerUserId ~= player.UserId then
			VfxEvent:FireClient(player, "Toast", { Text = "🔒 Apenas o dono pode ativar a habilidade desta torre!", Kind = "bad" })
			return
		end
		local def = GameConfig.Towers[tower.Key]
		local ab = def and def.Ability
		if not ab or tower.AbilityCooldown > 0 then
			return
		end
		local coins = MatchState.PlayerCoins[player.UserId] or 0
		if coins < ab.Cost then
			VfxEvent:FireClient(player, "Toast", { Text = "Moedas insuficientes para " .. ab.Name, Kind = "bad" })
			return
		end

		MatchState.PlayerCoins[player.UserId] = coins - ab.Cost
		local cmd = getCommanderBonus(player)
		tower.AbilityCooldown = ab.Cooldown * cmd.AbilityCooldownMult

		if tower.Key == "portal" then
			-- Teletransporta até 10 infectados/chefes no alcance de volta para a saída do portal
			local count = 0
			for _, z in pairs(ActiveZombies) do
				if (z.Position - tower.Position).Magnitude <= tower.Stats.Range + 10 then
					z.WaypointIndex = 1
					z.Position = tower.PortalExit
					if z.Model then
						z.Model:PivotTo(CFrame.new(z.Position))
					end
					count += 1
					if count >= 10 then
						break
					end
				end
			end
			VfxEvent:FireAllClients("PortalWarp3D", { Entry = tower.Position, Exit = tower.PortalExit })
		elseif tower.Key == "dino" then
			-- Rugido Sísmico: dano em área e stun de 2.2s ao redor do Dinossauro Cibernético
			local center = tower.DinoPos or tower.Position
			for _, z in pairs(ActiveZombies) do
				if (z.Position - center).Magnitude <= 26 then
					z.Hp -= tower.Stats.Damage * 3.2
					z.StunTimer = math.max(z.StunTimer or 0, 2.2)
				end
			end
			VfxEvent:FireAllClients("Explosion3D", { Position = center, Radius = 24, Color = Color3.fromRGB(34, 197, 94) })
		elseif tower.Key == "supplydepot" then
			spawnAirSupplyCrate()
		else
			-- Barragem / Sobrecarga / Jato de Napalm em área
			for _, z in pairs(ActiveZombies) do
				if (z.Position - tower.Position).Magnitude <= tower.Stats.Range + 18 then
					z.Hp -= math.max(120, tower.Stats.Damage * 2.5)
				end
			end
			VfxEvent:FireAllClients("Explosion3D", { Position = tower.Position, Radius = 28, Color = def.PrimaryColor })
		end
		broadcastMatchSnapshot()

	-- 4.8 DOAÇÃO DE MOEDAS POR PORCENTAGEM NO CO-OP (25%, 50%, 100% — VALIDADO NO SERVIDOR)
	elseif action == "DonateCoins" and type(payload) == "table" then
		local targetUserId = tonumber(payload.TargetUserId)
		local pct = tonumber(payload.Percentage)
		if not targetUserId or targetUserId == player.UserId then
			return
		end
		if pct ~= 0.25 and pct ~= 0.50 and pct ~= 1.00 then
			return
		end

		local targetPlayer = Players:GetPlayerByUserId(targetUserId)
		if not targetPlayer then
			return
		end

		local myCoins = math.floor(MatchState.PlayerCoins[player.UserId] or 0)
		local amount = math.floor(myCoins * pct)
		if amount < 10 then
			VfxEvent:FireClient(player, "Toast", { Text = "Saldo insuficiente para doação.", Kind = "bad" })
			return
		end

		MatchState.PlayerCoins[player.UserId] = myCoins - amount
		MatchState.PlayerCoins[targetUserId] = (MatchState.PlayerCoins[targetUserId] or 0) + amount
		VfxEvent:FireAllClients("Toast", {
			Text = string.format("💰 %s doou $%d (%d%%) para %s!", player.DisplayName, amount, math.floor(pct * 100), targetPlayer.DisplayName),
			Kind = "good",
		})
		broadcastMatchSnapshot()

	-- 4.9 PINGS TÁTICOS 3D NO MAPA
	elseif action == "SendPing" and type(payload) == "table" then
		local pos = payload.Position
		local kind = tostring(payload.Kind or "Alert")
		if typeof(pos) == "Vector3" then
			VfxEvent:FireAllClients("TacticalPing3D", {
				PlayerName = player.DisplayName,
				Position = pos,
				Kind = kind,
			})
		end

	-- 4.10 CONTROLE DE VELOCIDADE (1x, 2x, 3x) E INÍCIO DE ONDA
	elseif action == "SetGameSpeed" and type(payload) == "number" then
		local spd = math.clamp(math.floor(payload), 1, 3)
		MatchState.GameSpeed = spd
		broadcastMatchSnapshot()

	elseif action == "StartWave" then
		if MatchState.WaveActive or MatchState.GameOver then
			return
		end
		MatchState.Wave += 1
		MatchState.WaveActive = true

		-- Eventos Climáticos Dinâmicos a cada 6 ondas
		if MatchState.Wave % 6 == 0 then
			local events = { "toxic_fog", "emp_storm", "mutant_ambush" }
			MatchState.ActiveWeather = events[1 + (MatchState.Wave % #events)]
			local wDef = GameConfig.WeatherEvents[MatchState.ActiveWeather]
			if wDef then
				VfxEvent:FireAllClients("WeatherAlert", wDef)
			end
		else
			MatchState.ActiveWeather = nil
		end

		for _, t in pairs(ActiveTowers) do
			local ownerPlr = Players:GetPlayerByUserId(t.OwnerUserId)
			recalculateTowerStats(t, ownerPlr)
		end

		SpawnQueue = GameConfig.BuildWaveQueue(MatchState.Wave, MatchState.Difficulty, #Players:GetPlayers())
		SpawnTimer = 0.2
		broadcastMatchSnapshot()

	elseif action == "RestartMatch" and type(payload) == "table" then
		resetMatch(tostring(payload.MapId or MatchState.MapId), tostring(payload.Difficulty or MatchState.Difficulty), MatchState.Mode, MatchState.Division)
	end
end)

-- ============================================================================
-- 5. LOOP PRINCIPAL DE SIMULAÇÃO 3D (60 FPS NO SERVIDOR)
-- ============================================================================
local function spawnZombieFromSpec(spec: { [string]: any })
	if not ArenaFolder then
		return
	end
	local zombiesFolder = ArenaFolder:FindFirstChild("Zombies")
	if not zombiesFolder then
		return
	end

	local mapDef = GameConfig.Maps[MatchState.MapId] or GameConfig.Maps.metro
	local wps = mapDef.Waypoints
	local zDef = GameConfig.Zombies[spec.Key] or GameConfig.Zombies.common
	local maxHp = math.floor(zDef.Hp * (spec.HpMult or 1))
	local speed = zDef.Speed * (spec.SpeedMult or 1) * (if MatchState.ActiveWeather == "mutant_ambush" then 1.12 else 1.0)

	local zId = nextUid("Z")
	local model = ProceduralBuilder3D.BuildZombieModel3D(spec.Key, maxHp)
	model:PivotTo(CFrame.new(wps[1]))
	model.Parent = zombiesFolder

	ActiveZombies[zId] = {
		Id = zId,
		Key = spec.Key,
		Def = zDef,
		Hp = maxHp,
		MaxHp = maxHp,
		Speed = speed,
		Armor = zDef.Armor or 0,
		Reward = math.floor(zDef.Reward * (spec.RewardMult or 1) * (if MatchState.ActiveWeather == "mutant_ambush" then 1.20 else 1.0)),
		Position = wps[1],
		WaypointIndex = 1,
		DistanceTraveled = 0,
		SlowTimer = 0,
		SlowFactor = 0,
		StunTimer = 0,
		BurnTimer = 0,
		BurnDps = 0,
		PoisonTimer = 0,
		PoisonDps = 0,
		Model = model,
	}
end

local function updateZombieHpBar(z: { [string]: any })
	if not z.Model then
		return
	end
	local head = z.Model:FindFirstChild("Head")
	local bb = head and head:FindFirstChild("HpBar")
	local bg = bb and bb:FindFirstChild("Bg")
	local fill = bg and bg:FindFirstChild("Fill") :: Frame?
	if fill then
		fill.Size = UDim2.fromScale(math.clamp(z.Hp / math.max(1, z.MaxHp), 0, 1), 1)
	end
end

local function damageZombie(z: { [string]: any }, rawDmg: number, armorPen: number, isCrit: boolean, ownerTower: { [string]: any }?)
	local effectiveArmor = math.max(0, (z.Armor or 0) * (1 - math.clamp(armorPen, 0, 1)))
	local finalDmg = math.max(1, rawDmg * (1 - effectiveArmor))
	z.Hp -= finalDmg

	VfxEvent:FireAllClients("DamageHit3D", {
		Position = z.Position + Vector3.new(0, 3.5, 0),
		Damage = math.floor(finalDmg),
		Crit = isCrit,
	})

	if z.Hp <= 0 and ActiveZombies[z.Id] then
		ActiveZombies[z.Id] = nil
		if z.Model then
			z.Model:Destroy()
		end
		if ownerTower then
			ownerTower.Kills += 1
		end
		-- Distribui recompensa de moedas aos jogadores ativos
		local activePlayers = Players:GetPlayers()
		local share = math.max(1, math.floor(z.Reward / math.max(1, #activePlayers)))
		for _, plr in ipairs(activePlayers) do
			MatchState.PlayerCoins[plr.UserId] = (MatchState.PlayerCoins[plr.UserId] or 0) + share
			MatchState.PlayerKills[plr.UserId] = (MatchState.PlayerKills[plr.UserId] or 0) + 1
		end
	else
		updateZombieHpBar(z)
	end
end

RunService.Heartbeat:Connect(function(rawDt: number)
	if MatchState.GameOver or not ArenaFolder then
		return
	end
	local dt = math.min(0.1, rawDt) * MatchState.GameSpeed
	local mapDef = GameConfig.Maps[MatchState.MapId] or GameConfig.Maps.metro
	local wps = mapDef.Waypoints
	local barriersFolder = ArenaFolder:FindFirstChild("Barriers")

	-- 1. Spawn da Fila de Infectados da Onda
	if MatchState.WaveActive and #SpawnQueue > 0 then
		SpawnTimer -= dt
		if SpawnTimer <= 0 then
			local nextSpec = table.remove(SpawnQueue, 1)
			if nextSpec then
				spawnZombieFromSpec(nextSpec)
				SpawnTimer = nextSpec.SpawnDelay or 0.75
			end
		end
	end

	-- 2. Caixas de Suprimento Aéreo 3D periódicas
	if MatchState.WaveActive then
		SupplyDropTimer -= dt
		if SupplyDropTimer <= 0 then
			SupplyDropTimer = 34
			spawnAirSupplyCrate()
		end
	end

	-- 3. Movimento e Efeitos Contínuos dos Infectados 3D
	for zId, z in pairs(ActiveZombies) do
		if z.RegenPerSec or z.Def.RegenPerSec then
			z.Hp = math.min(z.MaxHp, z.Hp + (z.Def.RegenPerSec or 20) * dt)
		end
		if z.BurnTimer > 0 then
			z.BurnTimer -= dt
			damageZombie(z, z.BurnDps * dt, 0.5, false, nil)
		end
		if ActiveZombies[zId] and z.PoisonTimer > 0 then
			z.PoisonTimer -= dt
			z.Armor = math.max(0, z.Armor - 0.03 * dt)
			damageZombie(z, z.PoisonDps * dt, 0.8, false, nil)
		end

		if ActiveZombies[zId] then
			if z.StunTimer > 0 then
				z.StunTimer -= dt
			else
				local spdMult = 1.0
				if z.SlowTimer > 0 then
					z.SlowTimer -= dt
					spdMult = math.max(0.35, 1 - z.SlowFactor)
				end
				local step = z.Speed * spdMult * dt
				local targetWp = wps[z.WaypointIndex + 1]
				if targetWp then
					local delta = targetWp - z.Position
					local dist = delta.Magnitude
					if dist <= step then
						z.Position = targetWp
						z.WaypointIndex += 1
					else
						z.Position += (delta / dist) * step
					end
					z.DistanceTraveled += step
					if z.Model then
						local lookTarget = wps[z.WaypointIndex + 1] or (z.Position + Vector3.new(1, 0, 0))
						z.Model:PivotTo(CFrame.lookAt(z.Position, Vector3.new(lookTarget.X, z.Position.Y, lookTarget.Z)))
					end
				else
					-- Alcançou a Base Alfa!
					ActiveZombies[zId] = nil
					if z.Model then
						z.Model:Destroy()
					end
					MatchState.BaseLife = math.max(0, MatchState.BaseLife - (z.Def.Leak or 1))
					updateBaseAlfaBillboard()
					VfxEvent:FireAllClients("CameraShake", 0.45)

					if MatchState.BaseLife <= 0 then
						MatchState.GameOver = true
						MatchState.WaveActive = false
						if _G.QuarentenaZ_RecordMatchScore then
							for _, plr in ipairs(Players:GetPlayers()) do
								_G.QuarentenaZ_RecordMatchScore(
									plr,
									MatchState.Wave,
									MatchState.PlayerKills[plr.UserId] or 0,
									MatchState.Difficulty,
									MatchState.Mode,
									MatchState.MapId
								)
							end
						end
						broadcastMatchSnapshot()
						return
					end
				end
			end
		end
	end

	-- 4. Detonação de Minas Terrestres 3D com Stun Elétrico
	for i = #ActiveMines, 1, -1 do
		local mine = ActiveMines[i]
		mine.Life -= dt
		local triggered = false
		for _, z in pairs(ActiveZombies) do
			if not z.Def.Flying and (z.Position - mine.Position).Magnitude <= 5.5 then
				triggered = true
				break
			end
		end
		if triggered then
			for _, z in pairs(ActiveZombies) do
				if not z.Def.Flying and (z.Position - mine.Position).Magnitude <= 10.5 then
					z.StunTimer = math.max(z.StunTimer, mine.StunDuration)
					damageZombie(z, mine.Damage, 0.6, false, mine.OwnerTower)
				end
			end
			VfxEvent:FireAllClients("Explosion3D", { Position = mine.Position, Radius = 10, Color = Color3.fromRGB(250, 204, 21) })
		end
		if triggered or mine.Life <= 0 then
			if mine.Part then
				mine.Part:Destroy()
			end
			table.remove(ActiveMines, i)
		end
	end

	-- 5. Atualização e Disparo das Torres 3D (com Verificação de Linha de Visão Workspace:Raycast)
	for _, t in pairs(ActiveTowers) do
		if t.AbilityCooldown > 0 then
			t.AbilityCooldown = math.max(0, t.AbilityCooldown - dt)
		end
		t.Cooldown -= dt

		local def = GameConfig.Towers[t.Key]
		local st = t.Stats

		-- 5.1 Base de Suprimentos (Geração de Moedas)
		if st.IncomePerTick > 0 and MatchState.WaveActive then
			if t.Cooldown <= 0 then
				t.Cooldown = 1 / math.max(0.1, st.Rate)
				MatchState.PlayerCoins[t.OwnerUserId] = (MatchState.PlayerCoins[t.OwnerUserId] or 0) + st.IncomePerTick
				VfxEvent:FireAllClients("FloatingText", {
					Position = t.Position + Vector3.new(0, 4, 0),
					Text = "+$" .. tostring(st.IncomePerTick),
					Color = Color3.fromRGB(250, 204, 21),
				})
			end

		-- 5.2 Usina de Minas Terrestres (Ejeta Minas 3D com Stun na pista)
		elseif def.SpawnsTrackMines and MatchState.WaveActive then
			if t.Cooldown <= 0 and #ActiveMines < 40 then
				t.Cooldown = 1 / math.max(0.15, st.Rate)
				local wp = wps[math.clamp(math.random(2, #wps - 1), 1, #wps)]
				local minePos = wp + Vector3.new(math.random(-2, 2), 0.3, math.random(-2, 2))
				local fxFolder = ArenaFolder:FindFirstChild("Effects")
				local minePart = Instance.new("Part")
				minePart.Name = "Landmine3D"
				minePart.Shape = Enum.PartType.Cylinder
				minePart.Size = Vector3.new(0.6, 2.4, 2.4)
				minePart.CFrame = CFrame.new(minePos) * CFrame.Angles(0, 0, math.rad(90))
				minePart.Anchored = true
				minePart.CanCollide = false
				minePart.CanQuery = false
				minePart.Material = Enum.Material.Neon
				minePart.Color = Color3.fromRGB(250, 204, 21)
				minePart.Parent = fxFolder

				table.insert(ActiveMines, {
					Position = minePos,
					Damage = st.Damage,
					StunDuration = st.StunDuration or 0.85,
					Life = 25,
					OwnerTower = t,
					Part = minePart,
				})
			end

		-- 5.3 Domador Jurássico (Dinossauro Cibernético 3D patrulhando e mordendo)
		elseif def.HasCyberDino then
			t.DinoPatrolAngle = (t.DinoPatrolAngle or 0) + dt * 2.1
			local patrolCenter = t.Position + Vector3.new(0, 0, 8)
			t.DinoPos = patrolCenter + Vector3.new(math.cos(t.DinoPatrolAngle) * 7, 0, math.sin(t.DinoPatrolAngle) * 7)
			if t.DinoModel then
				t.DinoModel:PivotTo(CFrame.lookAt(t.DinoPos, patrolCenter))
			end
			if t.Cooldown <= 0 then
				local hitAny = false
				local hits = 0
				for _, z in pairs(ActiveZombies) do
					if not z.Def.Flying and (z.Position - t.DinoPos).Magnitude <= st.Range then
						hitAny = true
						hits += 1
						damageZombie(z, st.Damage, st.ArmorPen, false, t)
						if hits >= st.Pierce then
							break
						end
					end
				end
				if hitAny then
					t.Cooldown = 1 / math.max(0.2, st.Rate)
				end
			end

		-- 5.4 Metralhadora Direcional (Feixe Laser 3D bloqueado por barreiras via Workspace:Raycast)
		elseif def.DirectionalAim then
			if t.Cooldown <= 0 and MatchState.WaveActive then
				t.Cooldown = 1 / math.max(0.2, st.Rate)
				local bypass = LineOfSight3D.DoesTowerBypassLoS(def, t.PathLevels, t.IsParagon)
				local beamEnd, _ = LineOfSight3D.GetDirectionalBeamEnd3D(t.Position, t.AimPoint, st.Range, barriersFolder, bypass)
				local segVec = beamEnd - t.Position
				local segLen = segVec.Magnitude
				if segLen > 1 then
					local hits = 0
					for _, z in pairs(ActiveZombies) do
						if (not z.Def.Camo or st.DetectCamo) and (not z.Def.Flying or st.CanAir) then
							local proj = math.clamp((z.Position - t.Position):Dot(segVec.Unit), 0, segLen)
							local closest = t.Position + segVec.Unit * proj
							if (Vector3.new(z.Position.X, 2, z.Position.Z) - Vector3.new(closest.X, 2, closest.Z)).Magnitude <= 3.6 then
								damageZombie(z, st.Damage, st.ArmorPen, false, t)
								hits += 1
								if hits >= st.Pierce then
									break
								end
							end
						end
					end
					VfxEvent:FireAllClients("LaserBeam3D", {
						Origin = t.Position + Vector3.new(0, 2.5, 0),
						Target = beamEnd,
						Color = def.PrimaryColor,
					})
				end
			end

		-- 5.5 Torres Padrão & Sniper (Seleção de Alvo First/Last/Strong/Close + Workspace:Raycast)
		elseif st.Damage > 0 and t.Cooldown <= 0 then
			local bestTarget = nil
			local bestScore = -1e12
			local bypassLoS = LineOfSight3D.DoesTowerBypassLoS(def, t.PathLevels, t.IsParagon)

			for _, z in pairs(ActiveZombies) do
				if (not z.Def.Camo or st.DetectCamo) and (not z.Def.Flying or st.CanAir) then
					local dist = (z.Position - t.Position).Magnitude
					if dist <= st.Range then
						-- Verifica Linha de Visão 3D contra Pilares, Vagões e Muros
						local hasLoS = LineOfSight3D.HasLineOfSight3D(t.Position, z.Position, barriersFolder, bypassLoS)
						if hasLoS then
							local score = if t.Priority == "First"
								then z.DistanceTraveled
								elseif t.Priority == "Last" then -z.DistanceTraveled
								elseif t.Priority == "Strong" then z.Hp
								else -dist
							if score > bestScore then
								bestScore = score
								bestTarget = z
							end
						end
					end
				end
			end

			if bestTarget then
				t.Cooldown = 1 / math.max(0.15, st.Rate)
				if t.Model then
					t.Model:PivotTo(CFrame.lookAt(t.Position, Vector3.new(bestTarget.Position.X, t.Position.Y, bestTarget.Position.Z)))
				end

				local isCrit = math.random() < st.CritChance
				local dmg = st.Damage * (if isCrit then st.CritMult else 1.0)
				if bestTarget.Def.Big or bestTarget.Def.Boss then
					dmg *= st.BigMult
				end

				if st.SplashRadius > 0 then
					for _, z in pairs(ActiveZombies) do
						if (z.Position - bestTarget.Position).Magnitude <= st.SplashRadius then
							damageZombie(z, dmg, st.ArmorPen, isCrit, t)
							if st.StunDuration > 0 then
								z.StunTimer = math.max(z.StunTimer, st.StunDuration)
							end
						end
					end
					VfxEvent:FireAllClients("Explosion3D", { Position = bestTarget.Position, Radius = st.SplashRadius, Color = def.PrimaryColor })
				else
					damageZombie(bestTarget, dmg, st.ArmorPen, isCrit, t)
					if st.SlowFactor > 0 then
						bestTarget.SlowFactor = math.max(bestTarget.SlowFactor, st.SlowFactor)
						bestTarget.SlowTimer = math.max(bestTarget.SlowTimer, st.SlowDuration)
					end
					if st.FreezeChance > 0 and math.random() < st.FreezeChance then
						bestTarget.StunTimer = math.max(bestTarget.StunTimer, st.FreezeDuration)
					end
					if st.BurnDps > 0 then
						bestTarget.BurnDps = math.max(bestTarget.BurnDps, st.BurnDps)
						bestTarget.BurnTimer = math.max(bestTarget.BurnTimer, st.BurnDuration)
					end
					if st.PoisonDps > 0 then
						bestTarget.PoisonDps = math.max(bestTarget.PoisonDps, st.PoisonDps)
						bestTarget.PoisonTimer = math.max(bestTarget.PoisonTimer, st.PoisonDuration)
					end
					VfxEvent:FireAllClients("LaserBeam3D", {
						Origin = t.Position + Vector3.new(0, 2.5, 0),
						Target = bestTarget.Position + Vector3.new(0, 2.2, 0),
						Color = def.PrimaryColor,
					})
				end
			end
		end
	end

	-- 6. Verifica Fim da Onda
	if MatchState.WaveActive and #SpawnQueue == 0 and next(ActiveZombies) == nil then
		MatchState.WaveActive = false
		local waveClearBonus = 110 + MatchState.Wave * 16
		for _, plr in ipairs(Players:GetPlayers()) do
			MatchState.PlayerCoins[plr.UserId] = (MatchState.PlayerCoins[plr.UserId] or 0) + waveClearBonus
		end

		if MatchState.Wave == GameConfig.Match.VictoryWave and not MatchState.Victory then
			MatchState.Victory = true
			VfxEvent:FireAllClients("Toast", {
				Text = "🏆 VITÓRIA! Vocês resistiram às 40 Ondas! Modo Infinito liberado!",
				Kind = "good",
			})
			if _G.QuarentenaZ_RecordMatchScore then
				for _, plr in ipairs(Players:GetPlayers()) do
					_G.QuarentenaZ_RecordMatchScore(
						plr,
						MatchState.Wave,
						MatchState.PlayerKills[plr.UserId] or 0,
						MatchState.Difficulty,
						MatchState.Mode,
						MatchState.MapId
					)
				end
			end
		end
		broadcastMatchSnapshot()
	end

	SyncAccumulator += rawDt
	if SyncAccumulator >= 0.45 then
		SyncAccumulator = 0
		broadcastMatchSnapshot()
	end
end)

-- Inicializa a arena 3D assim que o servidor liga
task.defer(function()
	resetMatch("metro", "normal", "solo", "sectors")
end)

Players.PlayerAdded:Connect(function(plr: Player)
	if not MatchState.PlayerCoins[plr.UserId] then
		MatchState.PlayerSlots[plr.UserId] = #Players:GetPlayers()
		MatchState.PlayerCoins[plr.UserId] = GameConfig.Match.StartMoney
		MatchState.PlayerKills[plr.UserId] = 0
	end
	task.delay(1, broadcastMatchSnapshot)
end)
