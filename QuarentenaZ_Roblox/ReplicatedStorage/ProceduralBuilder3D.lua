--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — CONSTRUTOR PROCEDURAL 3D (ZERO ASSETS EXTERNOS)
-- Local no Roblox Studio: ReplicatedStorage > ProceduralBuilder3D (ModuleScript)
-- Responsável por construir 100% via código Luau:
--  1. Arena 3D Completa (Metrô Subterrâneo com trilhos/plataformas, Floresta, Industrial)
--  2. Base Alfa 3D com Barra de Vida BillboardGui e Portal de Invasão 3D
--  3. Barreiras Físicas 3D (Vagões Blindados, Pilares, Muros) para Workspace:Raycast
--  4. Modelos 3D das 22 Torres + Evolução Visual Progressiva (Skins T1..T5 e Ascendidas)
--  5. Dinossauro Cibernético 3D, Minas Terrestres 3D, Portais 3D e Caixas de Suprimento
--  6. Modelos 3D das 21 Classes de Infectados e Chefes (incluindo Boss Mutante Veloz)
-- ============================================================================

local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))

local ProceduralBuilder3D = {}

-- Utilitário rápido para criar BaseParts otimizadas e ancoradas
local function makePart(props: { [string]: any }): Part
	local p = Instance.new("Part")
	p.Anchored = if props.Anchored ~= nil then props.Anchored else true
	p.CanCollide = if props.CanCollide ~= nil then props.CanCollide else false
	p.CanQuery = if props.CanQuery ~= nil then props.CanQuery else true
	p.CanTouch = false
	p.CastShadow = if props.CastShadow ~= nil then props.CastShadow else true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = props.Material or Enum.Material.SmoothPlastic
	p.Color = props.Color or Color3.fromRGB(148, 163, 184)
	p.Size = props.Size or Vector3.new(2, 2, 2)
	if props.Shape then
		p.Shape = props.Shape
	end
	if props.Transparency then
		p.Transparency = props.Transparency
	end
	if props.CFrame then
		p.CFrame = props.CFrame
	elseif props.Position then
		p.Position = props.Position
	end
	p.Name = props.Name or "Part"
	if props.Parent then
		p.Parent = props.Parent
	end
	return p
end

-- ============================================================================
-- 1. CONSTRUÇÃO DA ARENA 3D (METRÔ SUBTERRÂNEO & MAPAS TÁTICOS)
-- ============================================================================
function ProceduralBuilder3D.BuildArena3D(mapId: string, coopPlayerCount: number?, divisionMode: string?): Folder
	local existing = Workspace:FindFirstChild("QuarentenaZ_Arena")
	if existing then
		existing:Destroy()
	end

	local mapDef = GameConfig.Maps[mapId] or GameConfig.Maps.metro
	local arena = Instance.new("Folder")
	arena.Name = "QuarentenaZ_Arena"
	arena:SetAttribute("MapId", mapDef.Id)
	arena.Parent = Workspace

	local barriersFolder = Instance.new("Folder")
	barriersFolder.Name = "Barriers"
	barriersFolder.Parent = arena

	local towersFolder = Instance.new("Folder")
	towersFolder.Name = "Towers"
	towersFolder.Parent = arena

	local zombiesFolder = Instance.new("Folder")
	zombiesFolder.Name = "Zombies"
	zombiesFolder.Parent = arena

	local fxFolder = Instance.new("Folder")
	fxFolder.Name = "Effects"
	fxFolder.Parent = arena

	-- Configuração de iluminação sci-fi atmosférica
	Lighting.Ambient = mapDef.Ambient
	Lighting.OutdoorAmbient = mapDef.Ambient
	Lighting.Brightness = 2.0
	Lighting.ClockTime = 20.5
	Lighting.FogColor = mapDef.FloorColor
	Lighting.FogEnd = 420

	-- Piso principal da arena
	makePart({
		Name = "ArenaFloor",
		Size = Vector3.new(280, 4, 170),
		Position = Vector3.new(0, 0, 0),
		Color = mapDef.FloorColor,
		Material = Enum.Material.Slate,
		CanCollide = true,
		CanQuery = true,
		Parent = arena,
	})

	-- Linhas de grade sci-fi sutis e iluminação de plataforma (Metrô Subterrâneo)
	for x = -120, 120, 30 do
		makePart({
			Name = "GridLineX",
			Size = Vector3.new(0.35, 0.08, 166),
			Position = Vector3.new(x, 2.04, 0),
			Color = mapDef.AccentColor,
			Material = Enum.Material.Neon,
			Transparency = 0.78,
			CanQuery = false,
			Parent = arena,
		})
	end

	-- Divisão visual de Setores Co-op no chão 3D (quando Setores Divididos estiver ativo)
	local pCount = math.clamp(coopPlayerCount or 1, 1, 4)
	if pCount > 1 and divisionMode ~= "free" then
		local sectorColors = {
			Color3.fromRGB(56, 189, 248),
			Color3.fromRGB(74, 222, 128),
			Color3.fromRGB(250, 204, 21),
			Color3.fromRGB(244, 63, 94),
		}
		local minX, maxX = -115, 115
		local sliceW = (maxX - minX) / pCount
		for s = 1, pCount do
			local sx = minX + (s - 0.5) * sliceW
			if s < pCount then
				local borderX = minX + s * sliceW
				makePart({
					Name = "CoopSectorBorder_" .. tostring(s),
					Size = Vector3.new(0.6, 0.14, 160),
					Position = Vector3.new(borderX, 2.08, 0),
					Color = Color3.fromRGB(56, 189, 248),
					Material = Enum.Material.Neon,
					Transparency = 0.35,
					CanQuery = false,
					Parent = arena,
				})
			end
			local marker = makePart({
				Name = "SectorMarker_P" .. tostring(s),
				Size = Vector3.new(12, 0.1, 6),
				Position = Vector3.new(sx, 2.06, -72),
				Color = sectorColors[s],
				Material = Enum.Material.Neon,
				Transparency = 0.5,
				CanQuery = false,
				Parent = arena,
			})
			local bb = Instance.new("BillboardGui")
			bb.Size = UDim2.fromOffset(110, 28)
			bb.StudsOffset = Vector3.new(0, 2.5, 0)
			bb.AlwaysOnTop = false
			bb.Parent = marker
			local lbl = Instance.new("TextLabel")
			lbl.Size = UDim2.fromScale(1, 1)
			lbl.BackgroundTransparency = 1
			lbl.Text = "SETOR P" .. tostring(s)
			lbl.TextColor3 = sectorColors[s]
			lbl.Font = Enum.Font.GothamBlack
			lbl.TextScaled = true
			lbl.Parent = bb
		end
	end

	-- Construção dos Segmentos 3D da Pista / Trilhos de Metrô entre os Waypoints
	local wps = mapDef.Waypoints
	for i = 1, #wps - 1 do
		local a = wps[i]
		local b = wps[i + 1]
		local mid = (a + b) * 0.5
		local dist = (b - a).Magnitude
		local cf = CFrame.lookAt(mid, b)

		-- Base da pista
		local trackPart = makePart({
			Name = "TrackSegment_" .. tostring(i),
			Size = Vector3.new(10, 0.35, dist + 6),
			CFrame = cf * CFrame.new(0, 0.15, 0),
			Color = mapDef.TrackColor,
			Material = Enum.Material.Concrete,
			CanQuery = true,
			Parent = arena,
		})
		trackPart:SetAttribute("IsTrack", true)

		-- Bordas laterais iluminadas / Trilhos de aço no Metrô Subterrâneo
		for _, side in ipairs({ -3.8, 3.8 }) do
			makePart({
				Name = "TrackRail",
				Size = Vector3.new(0.55, 0.5, dist + 4),
				CFrame = cf * CFrame.new(side, 0.32, 0),
				Color = if mapDef.Id == "metro" then Color3.fromRGB(148, 163, 184) else mapDef.AccentColor,
				Material = if mapDef.Id == "metro" then Enum.Material.Metal else Enum.Material.Neon,
				Transparency = if mapDef.Id == "metro" then 0 else 0.35,
				CanQuery = false,
				Parent = arena,
			})
		end

		-- Dormentes transversais no Metrô Subterrâneo
		if mapDef.Id == "metro" then
			local steps = math.floor(dist / 4.5)
			for s = 1, steps do
				local zOff = -dist * 0.5 + s * 4.5
				makePart({
					Name = "RailSleeper",
					Size = Vector3.new(8.6, 0.38, 1.1),
					CFrame = cf * CFrame.new(0, 0.22, zOff),
					Color = Color3.fromRGB(51, 39, 28),
					Material = Enum.Material.Wood,
					CanQuery = false,
					Parent = arena,
				})
			end
		end
	end

	-- Portal de Entrada dos Zumbis (Zona de Invasão à esquerda)
	local startPos = wps[1]
	local spawnGate = makePart({
		Name = "ZombieSpawnGate",
		Size = Vector3.new(3, 13, 14),
		Position = startPos + Vector3.new(-3, 6.5, 0),
		Color = Color3.fromRGB(239, 68, 68),
		Material = Enum.Material.Neon,
		Transparency = 0.2,
		CanQuery = false,
		Parent = arena,
	})
	local spBb = Instance.new("BillboardGui")
	spBb.Size = UDim2.fromOffset(140, 36)
	spBb.StudsOffset = Vector3.new(0, 9, 0)
	spBb.AlwaysOnTop = true
	spBb.Parent = spawnGate
	local spTxt = Instance.new("TextLabel")
	spTxt.Size = UDim2.fromScale(1, 1)
	spTxt.BackgroundColor3 = Color3.fromRGB(24, 10, 14)
	spTxt.BackgroundTransparency = 0.15
	spTxt.Text = "☣ ZONA DE INVASÃO"
	spTxt.TextColor3 = Color3.fromRGB(248, 113, 113)
	spTxt.Font = Enum.Font.GothamBlack
	spTxt.TextScaled = true
	spTxt.Parent = spBb

	-- Fortaleza 3D da Base Alfa (no Waypoint final à direita)
	local endPos = wps[#wps]
	local baseModel = Instance.new("Model")
	baseModel.Name = "BaseAlfa"
	baseModel.Parent = arena

	local bunkerCore = makePart({
		Name = "BunkerCore",
		Size = Vector3.new(18, 12, 22),
		Position = endPos + Vector3.new(6, 6, 0),
		Color = Color3.fromRGB(30, 41, 59),
		Material = Enum.Material.Metal,
		CanCollide = true,
		Parent = baseModel,
	})
	baseModel.PrimaryPart = bunkerCore

	makePart({
		Name = "BaseNeonShield",
		Size = Vector3.new(19, 2.2, 23),
		Position = endPos + Vector3.new(6, 11.2, 0),
		Color = Color3.fromRGB(16, 185, 129),
		Material = Enum.Material.Neon,
		CanQuery = false,
		Parent = baseModel,
	})

	-- Barra de Vida 3D sobre a Base Alfa
	local baseBb = Instance.new("BillboardGui")
	baseBb.Name = "BaseHealthGui"
	baseBb.Size = UDim2.fromOffset(180, 46)
	baseBb.StudsOffset = Vector3.new(0, 11, 0)
	baseBb.AlwaysOnTop = true
	baseBb.Parent = bunkerCore

	local bgFrame = Instance.new("Frame")
	bgFrame.Name = "Bg"
	bgFrame.Size = UDim2.fromScale(1, 1)
	bgFrame.BackgroundColor3 = Color3.fromRGB(9, 14, 24)
	bgFrame.BorderSizePixel = 0
	bgFrame.Parent = baseBb
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 6)
	corner.Parent = bgFrame

	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = Color3.fromRGB(16, 185, 129)
	fill.BorderSizePixel = 0
	fill.Parent = bgFrame
	local fillCorner = Instance.new("UICorner")
	fillCorner.CornerRadius = UDim.new(0, 6)
	fillCorner.Parent = fill

	local baseTitle = Instance.new("TextLabel")
	baseTitle.Name = "Title"
	baseTitle.Size = UDim2.fromScale(1, 1)
	baseTitle.BackgroundTransparency = 1
	baseTitle.Text = "🛡 BASE ALFA: 100 / 100"
	baseTitle.TextColor3 = Color3.fromRGB(255, 255, 255)
	baseTitle.Font = Enum.Font.GothamBlack
	baseTitle.TextScaled = true
	baseTitle.ZIndex = 2
	baseTitle.Parent = bgFrame

	-- Construção das Barreiras Físicas 3D (Bloqueio de Linha de Visão Workspace:Raycast)
	for _, bDef in ipairs(mapDef.Barriers or {}) do
		ProceduralBuilder3D.BuildBarrier3D(bDef, barriersFolder)
	end

	return arena
end

-- ============================================================================
-- 2. BARREIRAS FÍSICAS 3D (BLOQUEIO DE LINHA DE VISÃO + DEMOLIÇÃO COM MOEDAS)
-- ============================================================================
function ProceduralBuilder3D.BuildBarrier3D(bDef: { [string]: any }, parentFolder: Instance): Part
	local col = if bDef.Kind == "MetroWagon"
		then Color3.fromRGB(37, 99, 235)
		elseif bDef.Kind == "ConcretePillar" then Color3.fromRGB(71, 85, 105)
		elseif bDef.Kind == "RockMonolith" then Color3.fromRGB(87, 83, 78)
		else Color3.fromRGB(217, 119, 6)

	local barrier = makePart({
		Name = bDef.Id,
		Size = bDef.Size,
		Position = bDef.Position,
		Color = col,
		Material = Enum.Material.Metal,
		CanCollide = true,
		CanQuery = true, -- Crucial para Workspace:Raycast detectar o bloqueio de visão!
		Parent = parentFolder,
	})
	barrier:SetAttribute("IsBarrier", true)
	barrier:SetAttribute("BarrierId", bDef.Id)
	barrier:SetAttribute("BarrierName", bDef.Name)
	barrier:SetAttribute("DemolishCost", bDef.Cost)

	-- Faixa de alerta tático no topo da barreira
	makePart({
		Name = "HazardTrim",
		Size = Vector3.new(bDef.Size.X + 0.3, 0.8, bDef.Size.Z + 0.3),
		Position = bDef.Position + Vector3.new(0, bDef.Size.Y * 0.5 - 0.5, 0),
		Color = Color3.fromRGB(250, 204, 21),
		Material = Enum.Material.Neon,
		Transparency = 0.25,
		CanQuery = false,
		Parent = barrier,
	})

	-- Placa 3D indicando bloqueio de visão e custo de demolição
	local bb = Instance.new("BillboardGui")
	bb.Name = "BarrierLabel"
	bb.Size = UDim2.fromOffset(150, 40)
	bb.StudsOffset = Vector3.new(0, bDef.Size.Y * 0.5 + 3, 0)
	bb.MaxDistance = 120
	bb.AlwaysOnTop = false
	bb.Parent = barrier

	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.fromScale(1, 1)
	lbl.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	lbl.BackgroundTransparency = 0.2
	lbl.Text = string.format("🧱 %s\n🚫 Bloqueia Visão · Demolir: $%d", bDef.Name, bDef.Cost)
	lbl.TextColor3 = Color3.fromRGB(253, 224, 71)
	lbl.Font = Enum.Font.GothamBold
	lbl.TextScaled = true
	lbl.Parent = bb

	local cd = Instance.new("ClickDetector")
	cd.MaxActivationDistance = 180
	cd.Parent = barrier

	return barrier
end

-- ============================================================================
-- 3. CONSTRUTOR 3D DAS 22 TORRES + EVOLUÇÃO VISUAL PROGRESSIVA (SKINS T1..T5)
-- ============================================================================
function ProceduralBuilder3D.BuildTowerModel3D(
	towerKey: string,
	pathLevels: { number }?,
	isParagon: boolean?,
	ownerSlot: number?
): Model
	local def = GameConfig.Towers[towerKey] or GameConfig.Towers.gunner
	local lv = pathLevels or { 0, 0, 0 }
	local maxTier = math.max(lv[1] or 0, lv[2] or 0, lv[3] or 0)

	local model = Instance.new("Model")
	model.Name = "Tower_" .. towerKey

	-- Paleta dinâmica por Tier e Ascensão
	local slotColors = {
		[1] = Color3.fromRGB(56, 189, 248),
		[2] = Color3.fromRGB(74, 222, 128),
		[3] = Color3.fromRGB(250, 204, 21),
		[4] = Color3.fromRGB(244, 63, 94),
	}
	local ringColor = if isParagon
		then Color3.fromRGB(251, 191, 36)
		else (slotColors[ownerSlot or 1] or def.PrimaryColor)

	-- Pedestal Octogonal / Cilíndrico Blindado
	local base = makePart({
		Name = "Pedestal",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(1.4, 5.2, 5.2),
		CFrame = CFrame.new(0, 0.7, 0) * CFrame.Angles(0, 0, math.rad(90)),
		Color = def.SecondaryColor,
		Material = Enum.Material.Metal,
		Parent = model,
	})
	model.PrimaryPart = base

	-- Anel Neon de Tier / Propriedade Co-op
	makePart({
		Name = "TierRing",
		Shape = Enum.PartType.Cylinder,
		Size = Vector3.new(0.3, 5.6 + maxTier * 0.25, 5.6 + maxTier * 0.25),
		CFrame = CFrame.new(0, 0.25, 0) * CFrame.Angles(0, 0, math.rad(90)),
		Color = ringColor,
		Material = Enum.Material.Neon,
		CanQuery = false,
		Parent = model,
	})

	-- Cabeça Rotativa (TurretHead)
	local headColor = if isParagon then Color3.fromRGB(251, 191, 36) else def.PrimaryColor
	local head = makePart({
		Name = "TurretHead",
		Size = Vector3.new(2.8 + maxTier * 0.15, 2.2 + maxTier * 0.12, 3.0 + maxTier * 0.15),
		Position = Vector3.new(0, 2.4, 0),
		Color = headColor,
		Material = Enum.Material.Metal,
		CanQuery = false,
		Parent = model,
	})

	-- Canos de Disparo (evoluem conforme o Tier comprado: 1 cano em T0..1, 2 canos em T2..3, 3 canos + núcleo neon em T4..5)
	local barrelCount = if isParagon then 3 elseif maxTier >= 4 then 3 elseif maxTier >= 2 then 2 else 1
	local barrelSpacing = 0.85
	for b = 1, barrelCount do
		local xOff = (b - (barrelCount + 1) * 0.5) * barrelSpacing
		makePart({
			Name = "Barrel_" .. tostring(b),
			Size = Vector3.new(0.45, 0.45, 3.2 + maxTier * 0.3),
			Position = head.Position + Vector3.new(xOff, 0.1, -2.0),
			Color = if maxTier >= 3 or isParagon then def.PrimaryColor else Color3.fromRGB(71, 85, 105),
			Material = if maxTier >= 4 or isParagon then Enum.Material.Neon else Enum.Material.Metal,
			CanQuery = false,
			Parent = model,
		})
	end

	-- Evolução Visual Tier 2+: Placas de Blindagem Lateral
	if maxTier >= 2 or isParagon then
		for _, side in ipairs({ -1.7, 1.7 }) do
			makePart({
				Name = "ArmorPlate",
				Size = Vector3.new(0.4, 1.8, 2.6),
				Position = head.Position + Vector3.new(side, 0, 0),
				Color = def.SecondaryColor,
				Material = Enum.Material.DiamondPlate,
				CanQuery = false,
				Parent = model,
			})
		end
	end

	-- Evolução Visual Tier 3+: Núcleo de Energia Brilhante / Mira Laser
	if maxTier >= 3 or isParagon then
		makePart({
			Name = "ReactorCore",
			Shape = Enum.PartType.Ball,
			Size = Vector3.new(1.5, 1.5, 1.5),
			Position = head.Position + Vector3.new(0, 1.35, 0),
			Color = if isParagon then Color3.fromRGB(254, 240, 138) else def.PrimaryColor,
			Material = Enum.Material.Neon,
			CanQuery = false,
			Parent = model,
		})
	end

	-- Evolução Visual Ascendida (Paragon): Halo Orbital Dourado Supremo
	if isParagon then
		makePart({
			Name = "AscendedHalo",
			Shape = Enum.PartType.Cylinder,
			Size = Vector3.new(0.25, 7.5, 7.5),
			CFrame = CFrame.new(0, 4.8, 0) * CFrame.Angles(0, 0, math.rad(90)),
			Color = Color3.fromRGB(250, 204, 21),
			Material = Enum.Material.Neon,
			Transparency = 0.15,
			CanQuery = false,
			Parent = model,
		})
	end

	return model
end

-- ============================================================================
-- 4. CONSTRUTOR 3D DO DINOSSAURO CIBERNÉTICO (DOMADOR JURÁSSICO)
-- ============================================================================
function ProceduralBuilder3D.BuildCyberDino3D(tier: number, isParagon: boolean?): Model
	local dino = Instance.new("Model")
	dino.Name = "CyberDino3D"

	local bodyColor = if isParagon
		then Color3.fromRGB(245, 158, 11)
		elseif tier >= 4 then Color3.fromRGB(220, 38, 38)
		elseif tier >= 2 then Color3.fromRGB(234, 88, 12)
		else Color3.fromRGB(22, 163, 74)

	local torso = makePart({
		Name = "Torso",
		Size = Vector3.new(2.8, 3.0, 5.2),
		Position = Vector3.new(0, 3.2, 0),
		Color = bodyColor,
		Material = Enum.Material.SmoothPlastic,
		CanQuery = false,
		Parent = dino,
	})
	dino.PrimaryPart = torso

	-- Cabeça e Mandíbula Cibernética
	makePart({
		Name = "Head",
		Size = Vector3.new(2.4, 2.2, 3.2),
		Position = Vector3.new(0, 4.6, -3.2),
		Color = bodyColor,
		Material = Enum.Material.SmoothPlastic,
		CanQuery = false,
		Parent = dino,
	})

	-- Olhos Visor Neon
	makePart({
		Name = "CyberVisor",
		Size = Vector3.new(2.5, 0.55, 0.9),
		Position = Vector3.new(0, 5.0, -3.8),
		Color = Color3.fromRGB(56, 189, 248),
		Material = Enum.Material.Neon,
		CanQuery = false,
		Parent = dino,
	})

	-- Crista Dorsal Energizada
	for i = 1, 4 do
		makePart({
			Name = "DorsalSpike_" .. tostring(i),
			Size = Vector3.new(0.5, 1.1, 0.9),
			Position = Vector3.new(0, 4.9 - i * 0.2, -1.2 + i * 1.1),
			Color = Color3.fromRGB(52, 211, 153),
			Material = Enum.Material.Neon,
			CanQuery = false,
			Parent = dino,
		})
	end

	return dino
end

-- ============================================================================
-- 5. CONSTRUTOR 3D DAS 21 CLASSES DE INFECTADOS + BARRA DE VIDA BILLBOARD
-- ============================================================================
function ProceduralBuilder3D.BuildZombieModel3D(zombieKey: string, maxHp: number): Model
	local zDef = GameConfig.Zombies[zombieKey] or GameConfig.Zombies.common
	local sc = zDef.Scale or 1.0
	local yFly = if zDef.Flying then (zDef.FlyHeight or 9) else 0

	local model = Instance.new("Model")
	model.Name = "Zombie_" .. zombieKey

	local torso = makePart({
		Name = "Torso",
		Size = Vector3.new(2.2 * sc, 3.0 * sc, 1.3 * sc),
		Position = Vector3.new(0, 3.0 * sc + yFly, 0),
		Color = zDef.Color,
		Material = if zDef.Boss then Enum.Material.Metal else Enum.Material.SmoothPlastic,
		Transparency = if zDef.Camo then 0.42 else 0,
		CanQuery = true,
		Parent = model,
	})
	model.PrimaryPart = torso

	local head = makePart({
		Name = "Head",
		Size = Vector3.new(1.5 * sc, 1.5 * sc, 1.5 * sc),
		Position = torso.Position + Vector3.new(0, 2.3 * sc, 0),
		Color = zDef.Color,
		Material = Enum.Material.SmoothPlastic,
		Transparency = if zDef.Camo then 0.42 else 0,
		CanQuery = false,
		Parent = model,
	})

	-- Olhos brilhantes de infectado
	makePart({
		Name = "Eyes",
		Size = Vector3.new(1.1 * sc, 0.3 * sc, 0.2 * sc),
		Position = head.Position + Vector3.new(0, 0.1 * sc, -0.76 * sc),
		Color = if zDef.Boss then Color3.fromRGB(239, 68, 68) else Color3.fromRGB(163, 230, 53),
		Material = Enum.Material.Neon,
		CanQuery = false,
		Parent = model,
	})

	-- Escudo Frontal 3D para Zumbi Escudeiro
	if zDef.Shield then
		makePart({
			Name = "RiotShield",
			Size = Vector3.new(2.6 * sc, 3.4 * sc, 0.4 * sc),
			Position = torso.Position + Vector3.new(0, 0, -1.0 * sc),
			Color = Color3.fromRGB(51, 65, 85),
			Material = Enum.Material.Metal,
			CanQuery = false,
			Parent = model,
		})
	end

	-- Asas para Gárgula Voador
	if zDef.Flying then
		for _, side in ipairs({ -2.2, 2.2 }) do
			makePart({
				Name = "Wing",
				Size = Vector3.new(2.6 * sc, 0.3 * sc, 1.6 * sc),
				Position = torso.Position + Vector3.new(side * sc, 0.5 * sc, 0),
				Color = Color3.fromRGB(71, 85, 105),
				Material = Enum.Material.Neon,
				Transparency = 0.25,
				CanQuery = false,
				Parent = model,
			})
		end
	end

	-- Barra de Vida 3D acima do Infectado
	local bb = Instance.new("BillboardGui")
	bb.Name = "HpBar"
	bb.Size = UDim2.fromOffset(if zDef.Boss then 130 else 64, if zDef.Boss then 24 else 10)
	bb.StudsOffset = Vector3.new(0, 2.6 * sc, 0)
	bb.MaxDistance = 160
	bb.AlwaysOnTop = zDef.Boss == true
	bb.Parent = head

	local bg = Instance.new("Frame")
	bg.Name = "Bg"
	bg.Size = UDim2.fromScale(1, 1)
	bg.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	bg.BorderSizePixel = 0
	bg.Parent = bb

	local fill = Instance.new("Frame")
	fill.Name = "Fill"
	fill.Size = UDim2.fromScale(1, 1)
	fill.BackgroundColor3 = if zDef.Boss then Color3.fromRGB(239, 68, 68) else Color3.fromRGB(74, 222, 128)
	fill.BorderSizePixel = 0
	fill.Parent = bg

	if zDef.Boss then
		local lbl = Instance.new("TextLabel")
		lbl.Name = "BossName"
		lbl.Size = UDim2.fromScale(1, 1)
		lbl.BackgroundTransparency = 1
		lbl.Text = string.format("🚨 %s (%d)", zDef.Name, math.floor(maxHp))
		lbl.TextColor3 = Color3.fromRGB(255, 255, 255)
		lbl.Font = Enum.Font.GothamBlack
		lbl.TextScaled = true
		lbl.ZIndex = 2
		lbl.Parent = bg
	end

	return model
end

-- ============================================================================
-- 6. CAIXA DE SUPRIMENTO AÉREO 3D CLICÁVEL
-- ============================================================================
function ProceduralBuilder3D.BuildSupplyCrate3D(position: Vector3, crateId: string, parentFolder: Instance): Part
	local crate = makePart({
		Name = crateId,
		Size = Vector3.new(4.2, 4.2, 4.2),
		Position = position + Vector3.new(0, 2.2, 0),
		Color = Color3.fromRGB(234, 179, 8),
		Material = Enum.Material.Metal,
		CanCollide = false,
		CanQuery = true,
		Parent = parentFolder,
	})
	crate:SetAttribute("IsSupplyCrate", true)
	crate:SetAttribute("CrateId", crateId)

	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromOffset(140, 36)
	bb.StudsOffset = Vector3.new(0, 4.2, 0)
	bb.AlwaysOnTop = true
	bb.Parent = crate

	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.fromScale(1, 1)
	lbl.BackgroundColor3 = Color3.fromRGB(15, 23, 42)
	lbl.BackgroundTransparency = 0.15
	lbl.Text = "📦 SUPRIMENTO AÉREO\n(CLIQUE / TOQUE +$240)"
	lbl.TextColor3 = Color3.fromRGB(250, 204, 21)
	lbl.Font = Enum.Font.GothamBlack
	lbl.TextScaled = true
	lbl.Parent = bb

	local cd = Instance.new("ClickDetector")
	cd.MaxActivationDistance = 220
	cd.Parent = crate

	return crate
end

return ProceduralBuilder3D
