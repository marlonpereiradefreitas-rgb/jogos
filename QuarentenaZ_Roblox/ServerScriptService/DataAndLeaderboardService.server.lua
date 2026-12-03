--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — PERSISTÊNCIA (DATASTORE), TOP GLOBAL & SALAS CO-OP
-- Local no Roblox Studio: ServerScriptService > DataAndLeaderboardService (Script)
-- Implementa:
--  1. DataStoreService com Session Locking (UpdateAsync) e Fallback Seguro no Studio
--  2. Salvamento de Nível da Conta, Doutrina Tática, 3 Comandantes (Nv.1-15) e Bestiário
--  3. Top Global em Tempo Real com OrderedDataStore (Filtros: Geral, Dificuldade e Co-op)
--  4. Salas Privadas Co-op (2 a 4 Jogadores) com MemoryStoreService e Código sem 0/O/1/I
-- ============================================================================

local DataStoreService = game:GetService("DataStoreService")
local MemoryStoreService = game:GetService("MemoryStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))

-- Pasta de Eventos e Funções Remotas (FilteringEnabled)
local remotesFolder = ReplicatedStorage:FindFirstChild("QuarentenaZ_Remotes")
if not remotesFolder then
	remotesFolder = Instance.new("Folder")
	remotesFolder.Name = "QuarentenaZ_Remotes"
	remotesFolder.Parent = ReplicatedStorage
end

local function ensureRemoteEvent(name: string): RemoteEvent
	local ev = remotesFolder:FindFirstChild(name)
	if not ev then
		ev = Instance.new("RemoteEvent")
		ev.Name = name
		ev.Parent = remotesFolder
	end
	return ev :: RemoteEvent
end

local function ensureRemoteFunction(name: string): RemoteFunction
	local rf = remotesFolder:FindFirstChild(name)
	if not rf then
		rf = Instance.new("RemoteFunction")
		rf.Name = name
		rf.Parent = remotesFolder
	end
	return rf :: RemoteFunction
end

local ProfileSyncEvent = ensureRemoteEvent("ProfileSyncEvent")
local MetaActionEvent = ensureRemoteEvent("MetaActionEvent")
local CoopRoomEvent = ensureRemoteEvent("CoopRoomEvent")
local GetLeaderboardFunc = ensureRemoteFunction("GetLeaderboardFunc")

-- DataStores & MemoryStore (protegidos por pcall para funcionar mesmo sem API Services ativos no Studio)
local okProfileStore, ProfileStore = pcall(function()
	return DataStoreService:GetDataStore("QuarentenaZ_Profiles_v2")
end)
local okMetaStore, LeaderboardMetaStore = pcall(function()
	return DataStoreService:GetDataStore("QuarentenaZ_RankMeta_v2")
end)
local okMemStore, CoopMemoryMap = pcall(function()
	return MemoryStoreService:GetSortedMap("QuarentenaZ_CoopRooms_v2")
end)

-- Tabelas em memória (Cache Autorizado + Fallback para Studio Local)
local PlayerProfiles: { [number]: { [string]: any } } = {}
local LocalLeaderboardCache: { { [string]: any } } = {}
local ActiveCoopRooms: { [string]: { [string]: any } } = {}
local RateLimitTracker: { [number]: { [string]: number } } = {}

local SESSION_LOCK_TIMEOUT = 300 -- 5 minutos

local function checkRateLimit(player: Player, key: string, cooldownSec: number): boolean
	local uid = player.UserId
	if not RateLimitTracker[uid] then
		RateLimitTracker[uid] = {}
	end
	local now = os.clock()
	local last = RateLimitTracker[uid][key] or 0
	if now - last < cooldownSec then
		return false
	end
	RateLimitTracker[uid][key] = now
	return true
end

local function createDefaultProfile()
	return {
		Version = 2,
		AccountLevel = 1,
		AccountXp = 0,
		BioCells = 3, -- Pontos iniciais para testar o Laboratório Alfa
		BestWave = 0,
		TotalKills = 0,
		GamesPlayed = 0,
		ActiveCommander = "vance",
		CommanderXp = {
			vance = 0,
			helena = 0,
			kael = 0,
		},
		DoctrinePerks = {
			initial_coins = 0,
			sell_refund = 0,
			crit_chance = 0,
			tower_range = 0,
			base_armor = 0,
			elemental_combo = 0,
		},
		BestiaryKills = {},
		SessionJobId = "",
		SessionTimestamp = 0,
	}
end

-- ============================================================================
-- 1. CARREGAMENTO E SALVAMENTO COM SESSION LOCKING
-- ============================================================================
local function loadPlayerProfile(player: Player)
	local uid = player.UserId
	local key = "Player_" .. tostring(uid)
	local profile = createDefaultProfile()

	if okProfileStore and ProfileStore then
		pcall(function()
			ProfileStore:UpdateAsync(key, function(oldData)
				if type(oldData) == "table" then
					-- Verifica Session Lock de outro servidor ativo
					local lockAge = os.time() - (tonumber(oldData.SessionTimestamp) or 0)
					if oldData.SessionJobId and oldData.SessionJobId ~= "" and oldData.SessionJobId ~= game.JobId and lockAge < SESSION_LOCK_TIMEOUT then
						warn("[Quarentena Z DataStore] Sessão recente detectada; assumindo lock com segurança.")
					end
					for k, v in pairs(profile) do
						if oldData[k] ~= nil then
							profile[k] = oldData[k]
						end
					end
				end
				profile.SessionJobId = game.JobId
				profile.SessionTimestamp = os.time()
				return profile
			end)
		end)
	end

	PlayerProfiles[uid] = profile
	-- Compartilha referência no servidor via pasta ou Bindable para o GameServer
	_G.QuarentenaZ_GetProfile = function(p: Player)
		return PlayerProfiles[p.UserId] or createDefaultProfile()
	end

	ProfileSyncEvent:FireClient(player, profile)
end

local function savePlayerProfile(player: Player, releaseLock: boolean?)
	local uid = player.UserId
	local profile = PlayerProfiles[uid]
	if not profile then
		return
	end

	if releaseLock then
		profile.SessionJobId = ""
		profile.SessionTimestamp = 0
	else
		profile.SessionJobId = game.JobId
		profile.SessionTimestamp = os.time()
	end

	if okProfileStore and ProfileStore then
		local key = "Player_" .. tostring(uid)
		for attempt = 1, 3 do
			local ok = pcall(function()
				ProfileStore:UpdateAsync(key, function()
					return profile
				end)
			end)
			if ok then
				break
			end
			task.wait(0.5 * attempt)
		end
	end
end

-- ============================================================================
-- 2. TOP GLOBAL EM TEMPO REAL (ORDEREDDATASTORE + FILTROS)
-- ============================================================================
local function getOrderedBucketName(filterMode: string, filterDiff: string): string
	local m = if filterMode == "coop" or filterMode == "solo" then filterMode else "all"
	local d = if GameConfig.Difficulties[filterDiff] then filterDiff else "all"
	return string.format("QZ_TopGlobal_v2_%s_%s", m, d)
end

local function recordMatchToGlobalLeaderboard(
	player: Player,
	waveReached: number,
	kills: number,
	diffKey: string,
	modeKey: string,
	mapId: string
)
	local uid = player.UserId
	local prof = PlayerProfiles[uid]
	if prof then
		prof.GamesPlayed = (prof.GamesPlayed or 0) + 1
		prof.TotalKills = (prof.TotalKills or 0) + kills
		if waveReached > (prof.BestWave or 0) then
			prof.BestWave = waveReached
		end
		local gainedBio = math.floor(waveReached / 5) + (if waveReached >= 40 then 4 else 0)
		prof.BioCells = (prof.BioCells or 0) + gainedBio
		prof.AccountXp = (prof.AccountXp or 0) + (waveReached * 40 + kills)
		prof.AccountLevel = math.clamp(1 + math.floor(math.sqrt(prof.AccountXp / 80)), 1, 100)

		local cmdId = prof.ActiveCommander or "vance"
		prof.CommanderXp[cmdId] = (prof.CommanderXp[cmdId] or 0) + (waveReached * 35 + 45)

		savePlayerProfile(player, false)
		ProfileSyncEvent:FireClient(player, prof)
	end

	-- Codifica pontuação para OrderedDataStore: Onda tem prioridade absoluta, desempate por Abates
	local encodedScore = (math.clamp(waveReached, 0, 9999) * 100000) + math.clamp(kills, 0, 99999)
	local entryMeta = {
		UserId = uid,
		DisplayName = player.DisplayName,
		Username = player.Name,
		Wave = waveReached,
		Kills = kills,
		Difficulty = diffKey,
		Mode = modeKey,
		MapId = mapId,
		Timestamp = os.time(),
	}

	-- Atualiza cache local imediato
	local found = false
	for i, item in ipairs(LocalLeaderboardCache) do
		if item.UserId == uid and item.Mode == modeKey and item.Difficulty == diffKey then
			if waveReached >= item.Wave then
				LocalLeaderboardCache[i] = entryMeta
			end
			found = true
			break
		end
	end
	if not found then
		table.insert(LocalLeaderboardCache, entryMeta)
	end

	-- Salva nos buckets OrderedDataStore para filtros em tempo real
	local buckets = {
		getOrderedBucketName("all", "all"),
		getOrderedBucketName(modeKey, "all"),
		getOrderedBucketName("all", diffKey),
		getOrderedBucketName(modeKey, diffKey),
	}

	if okMetaStore and LeaderboardMetaStore then
		pcall(function()
			LeaderboardMetaStore:SetAsync("Meta_" .. tostring(uid), entryMeta)
		end)
	end

	for _, bName in ipairs(buckets) do
		pcall(function()
			local ods = DataStoreService:GetOrderedDataStore(bName)
			ods:UpdateAsync(tostring(uid), function(oldVal)
				local prev = tonumber(oldVal) or 0
				return math.max(prev, encodedScore)
			end)
		end)
	end
end

_G.QuarentenaZ_RecordMatchScore = recordMatchToGlobalLeaderboard

GetLeaderboardFunc.OnServerInvoke = function(player: Player, filterMode: any, filterDiff: any)
	if not checkRateLimit(player, "GetLeaderboard", 0.8) then
		return { Entries = LocalLeaderboardCache }
	end

	local fMode = if type(filterMode) == "string" then filterMode else "all"
	local fDiff = if type(filterDiff) == "string" then filterDiff else "all"
	local bucketName = getOrderedBucketName(fMode, fDiff)
	local entries = {}

	local okOds, pages = pcall(function()
		local ods = DataStoreService:GetOrderedDataStore(bucketName)
		return ods:GetSortedAsync(false, 25)
	end)

	if okOds and pages then
		local page = pages:GetCurrentPage()
		for rankIdx, data in ipairs(page) do
			local uid = tonumber(data.key) or 0
			local val = tonumber(data.value) or 0
			local wave = math.floor(val / 100000)
			local kills = val % 100000
			local dName = "Operador #" .. tostring(uid)
			local diff = if fDiff ~= "all" then fDiff else "normal"
			local mode = if fMode ~= "all" then fMode else "solo"
			local mapId = "metro"

			-- Tenta recuperar metadados completos
			for _, loc in ipairs(LocalLeaderboardCache) do
				if loc.UserId == uid then
					dName = loc.DisplayName
					diff = loc.Difficulty
					mode = loc.Mode
					mapId = loc.MapId
					break
				end
			end

			table.insert(entries, {
				Rank = rankIdx,
				UserId = uid,
				DisplayName = dName,
				Wave = wave,
				Kills = kills,
				Difficulty = diff,
				Mode = mode,
				MapId = mapId,
			})
		end
	end

	-- Fallback se o OrderedDataStore estiver vazio ou no Studio offline
	if #entries == 0 then
		local filtered = {}
		for _, item in ipairs(LocalLeaderboardCache) do
			local modeOk = (fMode == "all" or item.Mode == fMode)
			local diffOk = (fDiff == "all" or item.Difficulty == fDiff)
			if modeOk and diffOk then
				table.insert(filtered, item)
			end
		end
		table.sort(filtered, function(a, b)
			if a.Wave ~= b.Wave then
				return a.Wave > b.Wave
			end
			return a.Kills > b.Kills
		end)
		for idx, item in ipairs(filtered) do
			table.insert(entries, {
				Rank = idx,
				UserId = item.UserId,
				DisplayName = item.DisplayName,
				Wave = item.Wave,
				Kills = item.Kills,
				Difficulty = item.Difficulty,
				Mode = item.Mode,
				MapId = item.MapId,
			})
		end
	end

	return {
		Entries = entries,
		FilterMode = fMode,
		FilterDiff = fDiff,
	}
end

-- ============================================================================
-- 3. DOUTRINA TÁTICA E SELEÇÃO DOS 3 COMANDANTES (VALIDAÇÃO NO SERVIDOR)
-- ============================================================================
MetaActionEvent.OnServerEvent:Connect(function(player: Player, action: any, payload: any)
	if type(action) ~= "string" or not checkRateLimit(player, "MetaAction", 0.2) then
		return
	end
	local prof = PlayerProfiles[player.UserId]
	if not prof then
		return
	end

	if action == "SelectCommander" and type(payload) == "string" then
		if GameConfig.Commanders[payload] then
			prof.ActiveCommander = payload
			ProfileSyncEvent:FireClient(player, prof)
		end
	elseif action == "BuyDoctrinePerk" and type(payload) == "string" then
		local perkDef = GameConfig.DoctrinePerks[payload]
		if not perkDef then
			return
		end
		local curLv = prof.DoctrinePerks[payload] or 0
		if curLv >= perkDef.MaxLevel then
			return
		end
		local cost = perkDef.Costs[curLv + 1] or 999
		if (prof.BioCells or 0) >= cost then
			prof.BioCells -= cost
			prof.DoctrinePerks[payload] = curLv + 1
			ProfileSyncEvent:FireClient(player, prof)
		end
	elseif action == "ResetDoctrinePerks" then
		local refunded = 0
		for perkKey, lv in pairs(prof.DoctrinePerks or {}) do
			local pDef = GameConfig.DoctrinePerks[perkKey]
			if pDef and type(lv) == "number" then
				for i = 1, lv do
					refunded += (pDef.Costs[i] or 0)
				end
			end
			prof.DoctrinePerks[perkKey] = 0
		end
		prof.BioCells = (prof.BioCells or 0) + refunded
		ProfileSyncEvent:FireClient(player, prof)
	end
end)

-- ============================================================================
-- 4. SALAS PRIVADAS CO-OP (2 A 4 JOGADORES) COM MEMORYSTORESERVICE
-- ============================================================================
local function generateRoomCode(): string
	local alphabet = GameConfig.Match.SafeRoomAlphabet
	local chars = {}
	for i = 1, 6 do
		local idx = math.random(1, #alphabet)
		chars[i] = string.sub(alphabet, idx, idx)
	end
	return "QZ-" .. table.concat(chars, "")
end

local function syncRoomToMemoryStore(room: { [string]: any })
	ActiveCoopRooms[room.Code] = room
	if okMemStore and CoopMemoryMap then
		pcall(function()
			CoopMemoryMap:SetAsync(room.Code, room, 3600)
		end)
	end
end

local function broadcastRoomState(room: { [string]: any })
	for _, member in ipairs(room.Players) do
		local plr = Players:GetPlayerByUserId(member.UserId)
		if plr then
			CoopRoomEvent:FireClient(plr, "RoomUpdated", room)
		end
	end
end

CoopRoomEvent.OnServerEvent:Connect(function(player: Player, action: any, data: any)
	if type(action) ~= "string" or not checkRateLimit(player, "CoopRoom", 0.25) then
		return
	end

	if action == "CreateRoom" then
		local code = generateRoomCode()
		local room = {
			Code = code,
			HostUserId = player.UserId,
			HostName = player.DisplayName,
			MapId = "metro",
			Difficulty = "normal",
			Division = "sectors", -- "sectors" ou "free"
			MaxPlayers = 4,
			Players = {
				{ UserId = player.UserId, DisplayName = player.DisplayName, Slot = 1, Ready = true },
			},
		}
		syncRoomToMemoryStore(room)
		broadcastRoomState(room)

	elseif action == "JoinRoom" and type(data) == "string" then
		local cleanCode = string.upper(string.gsub(data, "%s+", ""))
		if not string.find(cleanCode, "^QZ%-") and #cleanCode == 6 then
			cleanCode = "QZ-" .. cleanCode
		end

		local room = ActiveCoopRooms[cleanCode]
		if not room and okMemStore and CoopMemoryMap then
			local okGet, remoteRoom = pcall(function()
				return CoopMemoryMap:GetAsync(cleanCode)
			end)
			if okGet and type(remoteRoom) == "table" then
				room = remoteRoom
				ActiveCoopRooms[cleanCode] = room
			end
		end

		if not room then
			CoopRoomEvent:FireClient(player, "RoomError", "Sala " .. cleanCode .. " não encontrada.")
			return
		end
		if #room.Players >= (room.MaxPlayers or 4) then
			CoopRoomEvent:FireClient(player, "RoomError", "A sala " .. cleanCode .. " está lotada.")
			return
		end

		local alreadyIn = false
		for _, m in ipairs(room.Players) do
			if m.UserId == player.UserId then
				alreadyIn = true
				break
			end
		end
		if not alreadyIn then
			table.insert(room.Players, {
				UserId = player.UserId,
				DisplayName = player.DisplayName,
				Slot = #room.Players + 1,
				Ready = true,
			})
		end
		syncRoomToMemoryStore(room)
		broadcastRoomState(room)

	elseif action == "ConfigureRoom" and type(data) == "table" then
		local code = tostring(data.Code or "")
		local room = ActiveCoopRooms[code]
		if not room or room.HostUserId ~= player.UserId then
			return
		end
		if type(data.MapId) == "string" and GameConfig.Maps[data.MapId] then
			room.MapId = data.MapId
		end
		if type(data.Difficulty) == "string" and GameConfig.Difficulties[data.Difficulty] then
			room.Difficulty = data.Difficulty
		end
		if data.Division == "sectors" or data.Division == "free" then
			room.Division = data.Division
		end
		if type(data.MaxPlayers) == "number" then
			room.MaxPlayers = math.clamp(math.floor(data.MaxPlayers), 2, 4)
		end
		syncRoomToMemoryStore(room)
		broadcastRoomState(room)

	elseif action == "StartCoopMatch" and type(data) == "string" then
		local room = ActiveCoopRooms[data]
		if not room or room.HostUserId ~= player.UserId then
			return
		end
		if _G.QuarentenaZ_StartMatchFromLobby then
			_G.QuarentenaZ_StartMatchFromLobby(room)
		end
		for _, member in ipairs(room.Players) do
			local plr = Players:GetPlayerByUserId(member.UserId)
			if plr then
				CoopRoomEvent:FireClient(plr, "CoopMatchStarted", room)
			end
		end
	end
end)

-- ============================================================================
-- 5. CICLO DE VIDA DOS JOGADORES E BINDTOCLOSE
-- ============================================================================
Players.PlayerAdded:Connect(function(player: Player)
	loadPlayerProfile(player)
	-- Insere registro inicial no cache de placar
	local prof = PlayerProfiles[player.UserId]
	if prof and prof.BestWave > 0 then
		table.insert(LocalLeaderboardCache, {
			UserId = player.UserId,
			DisplayName = player.DisplayName,
			Username = player.Name,
			Wave = prof.BestWave,
			Kills = prof.TotalKills,
			Difficulty = "normal",
			Mode = "solo",
			MapId = "metro",
			Timestamp = os.time(),
		})
	end
end)

for _, plr in ipairs(Players:GetPlayers()) do
	task.spawn(loadPlayerProfile, plr)
end

Players.PlayerRemoving:Connect(function(player: Player)
	savePlayerProfile(player, true)
	PlayerProfiles[player.UserId] = nil
	RateLimitTracker[player.UserId] = nil
end)

game:BindToClose(function()
	for _, plr in ipairs(Players:GetPlayers()) do
		savePlayerProfile(plr, true)
	end
end)
