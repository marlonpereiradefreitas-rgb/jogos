--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — CÂMERA TÁTICA 3D, DRAG & DROP BTD6 E VFX
-- Local no Roblox Studio: StarterPlayer > StarterPlayerScripts > TacticalClient (LocalScript)
-- Implementa:
--  1. Câmera Aérea/Isométrica Híbrida (WASD/Botão Direito no PC + Pinch-to-Zoom e Pan no Mobile)
--  2. Arrastar e Soltar Torres 3D (Drag & Drop BTD6) com Finger Offset (-58px acima do dedo)
--  3. Anel 3D de Alcance em Tempo Real (Verde/Ciano = válido, Vermelho = bloqueado)
--  4. Projeção 3D da Zona de Sombra Bloqueada (Workspace:Raycast) para Sniper e Direcional
--  5. Object Pooling de Números Flutuantes de Dano (BillboardGui), Hit-Flash, Shake e SoundService
-- ============================================================================

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local LocalPlayer = Players.LocalPlayer
local Camera = Workspace.CurrentCamera

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))
local ProceduralBuilder3D = require(ReplicatedStorage:WaitForChild("ProceduralBuilder3D"))
local LineOfSight3D = require(ReplicatedStorage:WaitForChild("LineOfSight3D"))

local remotesFolder = ReplicatedStorage:WaitForChild("QuarentenaZ_Remotes") :: Folder
local CombatActionEvent = remotesFolder:WaitForChild("CombatActionEvent") :: RemoteEvent
local VfxEvent = remotesFolder:WaitForChild("VfxEvent") :: RemoteEvent

-- ============================================================================
-- 1. GERENCIADOR DE ÁUDIO TÁTICO (SOUNDSERVICE)
-- ============================================================================
local SoundBank: { [string]: Sound } = {}
local soundSpecs = {
	ui = { Id = "rbxassetid://6895079853", Volume = 0.35, Pitch = 1.1 },
	build = { Id = "rbxassetid://9119713951", Volume = 0.5, Pitch = 1.0 },
	upgrade = { Id = "rbxassetid://9119720940", Volume = 0.55, Pitch = 1.15 },
	laser = { Id = "rbxassetid://9114224721", Volume = 0.25, Pitch = 1.25 },
	explosion = { Id = "rbxassetid://9114221580", Volume = 0.5, Pitch = 0.95 },
	error = { Id = "rbxassetid://9114074523", Volume = 0.45, Pitch = 0.9 },
}

for k, spec in pairs(soundSpecs) do
	local s = Instance.new("Sound")
	s.Name = "QZ_Sfx_" .. k
	s.SoundId = spec.Id
	s.Volume = spec.Volume
	s.PlaybackSpeed = spec.Pitch
	s.Parent = SoundService
	SoundBank[k] = s
end

local function playSfx(name: string)
	local s = SoundBank[name]
	if s then
		s:Play()
	end
end

-- ============================================================================
-- 2. CÂMERA TÁTICA 3D HÍBRIDA (PAN, ZOOM E PINCH-TO-ZOOM MOBILE)
-- ============================================================================
local CamState = {
	Focus = Vector3.new(0, 2, 8),
	TargetFocus = Vector3.new(0, 2, 8),
	Height = 108,
	TargetHeight = 108,
	PitchDeg = -58,
	RightDragging = false,
	LastMousePos = Vector2.zero,
	PinchStartHeight = 108,
	ShakeIntensity = 0,
	Connections = {} :: { RBXScriptConnection },
}

local function triggerCameraShake(amount: number)
	CamState.ShakeIntensity = math.min(2.5, CamState.ShakeIntensity + amount)
end

-- ============================================================================
-- 3. SISTEMA DE ARRASTO 3D (DRAG & DROP BTD6 COM FINGER OFFSET MOBILE)
-- ============================================================================
local PreviewFolder = Instance.new("Folder")
PreviewFolder.Name = "QuarentenaZ_ClientPreview3D"
PreviewFolder.Parent = Workspace

local ShadowZonesFolder = Instance.new("Folder")
ShadowZonesFolder.Name = "BlockedLoSShadows3D"
ShadowZonesFolder.Parent = PreviewFolder

local RangeRingPart = Instance.new("Part")
RangeRingPart.Name = "RangeRing3D"
RangeRingPart.Shape = Enum.PartType.Cylinder
RangeRingPart.Anchored = true
RangeRingPart.CanCollide = false
RangeRingPart.CanQuery = false
RangeRingPart.CanTouch = false
RangeRingPart.CastShadow = false
RangeRingPart.Material = Enum.Material.Neon
RangeRingPart.Transparency = 1
RangeRingPart.Size = Vector3.new(0.2, 40, 40)
RangeRingPart.Parent = PreviewFolder

local LaserPreviewPart = Instance.new("Part")
LaserPreviewPart.Name = "DirectionalLaserPreview3D"
LaserPreviewPart.Anchored = true
LaserPreviewPart.CanCollide = false
LaserPreviewPart.CanQuery = false
LaserPreviewPart.CanTouch = false
LaserPreviewPart.CastShadow = false
LaserPreviewPart.Material = Enum.Material.Neon
LaserPreviewPart.Color = Color3.fromRGB(56, 189, 248)
LaserPreviewPart.Transparency = 1
LaserPreviewPart.Size = Vector3.new(0.45, 0.45, 40)
LaserPreviewPart.Parent = PreviewFolder

local PlacementState = {
	ActiveTowerKey = nil :: string?,
	GhostModel = nil :: Model?,
	HoveredWorldPos = Vector3.new(0, 2, 0),
	IsValidSpot = false,
	SelectedTowerId = nil :: string?,
	TargetingMode = nil :: string?, -- "AimPoint" ou "PortalExit"
}

-- Converte posição 2D da tela para o plano 3D do chão da arena (Y = 2), aplicando Finger Offset no Mobile!
local function screenToArenaGround(screenPos: Vector2, applyMobileFingerOffset: boolean): Vector3
	local finalScreen = screenPos
	if applyMobileFingerOffset and UserInputService.TouchEnabled then
		-- Desloca 58px acima do dedo para que o jogador veja a torre e o centro da mira com clareza
		finalScreen = Vector2.new(screenPos.X, math.max(24, screenPos.Y - 58))
	end

	local ray = Camera:ViewportPointToRay(finalScreen.X, finalScreen.Y)
	if math.abs(ray.Direction.Y) < 0.001 then
		return Vector3.new(0, 2, 0)
	end
	local t = (2.0 - ray.Origin.Y) / ray.Direction.Y
	local hit = ray.Origin + ray.Direction * t
	return Vector3.new(math.clamp(hit.X, -116, 116), 2, math.clamp(hit.Z, -74, 74))
end

local function checkClientPlacementValidity(pos: Vector3): boolean
	if math.abs(pos.X) > 116 or math.abs(pos.Z) > 74 then
		return false
	end

	local arena = Workspace:FindFirstChild("QuarentenaZ_Arena")
	local mapId = (arena and tostring(arena:GetAttribute("MapId"))) or "metro"
	local mapDef = GameConfig.Maps[mapId] or GameConfig.Maps.metro
	local wps = mapDef.Waypoints

	for i = 1, #wps - 1 do
		local a = Vector3.new(wps[i].X, 2, wps[i].Z)
		local b = Vector3.new(wps[i + 1].X, 2, wps[i + 1].Z)
		local ab = b - a
		local t = math.clamp((pos - a):Dot(ab) / math.max(0.01, ab:Dot(ab)), 0, 1)
		local closest = a + ab * t
		if (pos - closest).Magnitude < 7.2 then
			return false
		end
	end

	if arena then
		local barriers = arena:FindFirstChild("Barriers")
		if barriers then
			for _, bar in ipairs(barriers:GetChildren()) do
				if bar:IsA("BasePart") then
					local bPos = Vector3.new(bar.Position.X, 2, bar.Position.Z)
					local radius = math.max(bar.Size.X, bar.Size.Z) * 0.5 + 3.0
					if (pos - bPos).Magnitude < radius then
						return false
					end
				end
			end
		end
		local towers = arena:FindFirstChild("Towers")
		if towers then
			for _, tw in ipairs(towers:GetChildren()) do
				if tw:IsA("Model") and tw.PrimaryPart then
					local tPos = Vector3.new(tw.PrimaryPart.Position.X, 2, tw.PrimaryPart.Position.Z)
					if (pos - tPos).Magnitude < 5.6 then
						return false
					end
				end
			end
		end
	end

	return true
end

local function clearPlacementPreview()
	PlacementState.ActiveTowerKey = nil
	if PlacementState.GhostModel then
		PlacementState.GhostModel:Destroy()
		PlacementState.GhostModel = nil
	end
	LaserPreviewPart.Transparency = 1
	if not PlacementState.SelectedTowerId then
		RangeRingPart.Transparency = 1
		ShadowZonesFolder:ClearAllChildren()
	end
end

local function beginTowerDragOrPlace(towerKey: string)
	local def = GameConfig.Towers[towerKey]
	if not def then
		return
	end
	clearPlacementPreview()
	PlacementState.ActiveTowerKey = towerKey
	PlacementState.TargetingMode = nil

	local ghost = ProceduralBuilder3D.BuildTowerModel3D(towerKey, { 0, 0, 0 }, false, 1)
	for _, desc in ipairs(ghost:GetDescendants()) do
		if desc:IsA("BasePart") then
			desc.Transparency = math.max(desc.Transparency, 0.35)
			desc.CanCollide = false
			desc.CanQuery = false
		end
	end
	ghost.Parent = PreviewFolder
	PlacementState.GhostModel = ghost
	playSfx("ui")
end

local function updatePlacementVisuals(screenPos: Vector2)
	local arena = Workspace:FindFirstChild("QuarentenaZ_Arena")
	local barriersFolder = arena and arena:FindFirstChild("Barriers")

	if PlacementState.ActiveTowerKey then
		local tKey = PlacementState.ActiveTowerKey
		local def = GameConfig.Towers[tKey]
		local worldPos = screenToArenaGround(screenPos, true)
		PlacementState.HoveredWorldPos = worldPos
		local valid = checkClientPlacementValidity(worldPos)
		PlacementState.IsValidSpot = valid

		if PlacementState.GhostModel then
			PlacementState.GhostModel:PivotTo(CFrame.new(worldPos))
		end

		local diam = math.min(180, def.Range * 2)
		RangeRingPart.Size = Vector3.new(0.18, diam, diam)
		RangeRingPart.CFrame = CFrame.new(worldPos + Vector3.new(0, 0.12, 0)) * CFrame.Angles(0, 0, math.rad(90))
		RangeRingPart.Color = if valid then Color3.fromRGB(16, 185, 129) else Color3.fromRGB(239, 68, 68)
		RangeRingPart.Transparency = 0.65

		-- Se for Sniper, Torre Direcional ou torre bloqueada por barreiras, desenha as zonas de sombra 3D no chão
		if def.LineOfSightBlocked then
			LineOfSight3D.RenderShadowZones3D(worldPos, def.Range, barriersFolder, ShadowZonesFolder)
		else
			ShadowZonesFolder:ClearAllChildren()
		end

		-- Se for a Torre Direcional (dartgun), renderiza o feixe laser 3D em tempo real durante o arrasto
		if def.DirectionalAim then
			local beamEnd, blocked = LineOfSight3D.GetDirectionalBeamEnd3D(worldPos, Vector3.new(0, 2, 0), def.Range, barriersFolder, false)
			local start = worldPos + Vector3.new(0, 2.5, 0)
			local dist = (beamEnd - start).Magnitude
			LaserPreviewPart.Size = Vector3.new(0.45, 0.45, dist)
			LaserPreviewPart.CFrame = CFrame.lookAt((start + beamEnd) * 0.5, beamEnd)
			LaserPreviewPart.Color = if blocked then Color3.fromRGB(239, 68, 68) else Color3.fromRGB(56, 189, 248)
			LaserPreviewPart.Transparency = 0.3
		else
			LaserPreviewPart.Transparency = 1
		end
	end
end

local function commitTowerPlacementAtCurrentPos()
	local tKey = PlacementState.ActiveTowerKey
	if not tKey then
		return
	end
	if PlacementState.IsValidSpot then
		CombatActionEvent:FireServer("PlaceTower", {
			Key = tKey,
			Position = PlacementState.HoveredWorldPos,
		})
		playSfx("build")
		clearPlacementPreview()
	else
		playSfx("error")
		clearPlacementPreview()
	end
end

-- ============================================================================
-- 4. OBJECT POOLING DE NÚMEROS FLUTUANTES DE DANO (BILLBOARDGUI) & VFX 3D
-- ============================================================================
local DamagePopupPool: { { Part: Part, Label: TextLabel, Busy: boolean } } = {}
for i = 1, 36 do
	local p = Instance.new("Part")
	p.Name = "PooledDamageAnchor_" .. tostring(i)
	p.Size = Vector3.new(0.2, 0.2, 0.2)
	p.Transparency = 1
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.Position = Vector3.new(0, -100, 0)
	p.Parent = PreviewFolder

	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromOffset(90, 32)
	bb.AlwaysOnTop = true
	bb.Enabled = false
	bb.Parent = p

	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.fromScale(1, 1)
	lbl.BackgroundTransparency = 1
	lbl.Font = Enum.Font.GothamBlack
	lbl.TextScaled = true
	lbl.TextStrokeTransparency = 0.2
	lbl.Parent = bb

	table.insert(DamagePopupPool, { Part = p, Gui = bb, Label = lbl, Busy = false })
end

local function spawnFloatingText3D(pos: Vector3, text: string, color: Color3, isBig: boolean?)
	for _, item in ipairs(DamagePopupPool) do
		if not item.Busy then
			item.Busy = true
			local startPos = pos + Vector3.new((math.random() - 0.5) * 2.2, 0.5, (math.random() - 0.5) * 2.2)
			item.Part.Position = startPos
			item.Label.Text = text
			item.Label.TextColor3 = color
			item.Gui.Size = if isBig then UDim2.fromOffset(125, 42) else UDim2.fromOffset(82, 28)
			item.Gui.Enabled = true

			local tw = TweenService:Create(item.Part, TweenInfo.new(0.55, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
				Position = startPos + Vector3.new(0, 4.2, 0),
			})
			tw:Play()
			task.delay(0.56, function()
				item.Gui.Enabled = false
				item.Part.Position = Vector3.new(0, -100, 0)
				item.Busy = false
			end)
			break
		end
	end
end

local function renderTransientLaser3D(origin: Vector3, target: Vector3, color: Color3)
	local dist = (target - origin).Magnitude
	if dist < 0.5 then
		return
	end
	local beam = Instance.new("Part")
	beam.Anchored = true
	beam.CanCollide = false
	beam.CanQuery = false
	beam.CanTouch = false
	beam.CastShadow = false
	beam.Material = Enum.Material.Neon
	beam.Color = color
	beam.Size = Vector3.new(0.28, 0.28, dist)
	beam.CFrame = CFrame.lookAt((origin + target) * 0.5, target)
	beam.Parent = PreviewFolder

	local tw = TweenService:Create(beam, TweenInfo.new(0.12), { Transparency = 1 })
	tw:Play()
	task.delay(0.13, function()
		beam:Destroy()
	end)
end

local function renderExplosionSphere3D(pos: Vector3, radius: number, color: Color3)
	playSfx("explosion")
	local sphere = Instance.new("Part")
	sphere.Shape = Enum.PartType.Ball
	sphere.Anchored = true
	sphere.CanCollide = false
	sphere.CanQuery = false
	sphere.CanTouch = false
	sphere.CastShadow = false
	sphere.Material = Enum.Material.Neon
	sphere.Color = color
	sphere.Transparency = 0.25
	sphere.Size = Vector3.new(2, 2, 2)
	sphere.Position = pos
	sphere.Parent = PreviewFolder

	local d = radius * 2
	local tw = TweenService:Create(sphere, TweenInfo.new(0.28, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
		Size = Vector3.new(d, d, d),
		Transparency = 1,
	})
	tw:Play()
	task.delay(0.30, function()
		sphere:Destroy()
	end)
end

table.insert(CamState.Connections, VfxEvent.OnClientEvent:Connect(function(kind: string, data: any)
	if kind == "DamageHit3D" and type(data) == "table" then
		local txt = if data.Crit then ("💥 " .. tostring(data.Damage) .. "!") else tostring(data.Damage)
		local col = if data.Crit then Color3.fromRGB(250, 204, 21) else Color3.fromRGB(248, 250, 252)
		spawnFloatingText3D(data.Position, txt, col, data.Crit)
	elseif kind == "FloatingText" and type(data) == "table" then
		spawnFloatingText3D(data.Position, tostring(data.Text), data.Color or Color3.fromRGB(52, 211, 153), true)
	elseif kind == "LaserBeam3D" and type(data) == "table" then
		renderTransientLaser3D(data.Origin, data.Target, data.Color or Color3.fromRGB(56, 189, 248))
	elseif kind == "Explosion3D" and type(data) == "table" then
		renderExplosionSphere3D(data.Position, tonumber(data.Radius) or 12, data.Color or Color3.fromRGB(249, 115, 22))
	elseif kind == "UpgradeBurst3D" and type(data) == "table" then
		playSfx("upgrade")
		renderExplosionSphere3D(data.Position, 8, data.Color or Color3.fromRGB(56, 189, 248))
	elseif kind == "PortalWarp3D" and type(data) == "table" then
		renderExplosionSphere3D(data.Entry, 12, Color3.fromRGB(192, 132, 252))
		renderExplosionSphere3D(data.Exit, 12, Color3.fromRGB(56, 189, 248))
	elseif kind == "TacticalPing3D" and type(data) == "table" then
		playSfx("ui")
		renderExplosionSphere3D(data.Position, 10, Color3.fromRGB(56, 189, 248))
		spawnFloatingText3D(data.Position + Vector3.new(0, 4, 0), "📍 " .. tostring(data.PlayerName) .. ": " .. tostring(data.Kind), Color3.fromRGB(56, 189, 248), true)
	elseif kind == "CameraShake" then
		triggerCameraShake(tonumber(data) or 0.4)
	elseif kind == "Toast" and _G.QuarentenaZ_ShowToast then
		_G.QuarentenaZ_ShowToast(data.Text, data.Kind)
	elseif kind == "WeatherAlert" and _G.QuarentenaZ_ShowWeatherBanner then
		_G.QuarentenaZ_ShowWeatherBanner(data)
	end
end))

-- ============================================================================
-- 5. ENTRADAS DE USUÁRIO (MOUSE, TECLADO E GESTOS MOBILE)
-- ============================================================================
table.insert(CamState.Connections, UserInputService.InputBegan:Connect(function(input: InputObject, gameProcessed: boolean)
	if input.UserInputType == Enum.UserInputType.MouseButton2 then
		CamState.RightDragging = true
		CamState.LastMousePos = UserInputService:GetMouseLocation()
		if PlacementState.ActiveTowerKey then
			clearPlacementPreview()
		end
	elseif input.KeyCode == Enum.KeyCode.Escape then
		clearPlacementPreview()
		PlacementState.TargetingMode = nil
	end

	if gameProcessed then
		return
	end

	if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
		local screenPos = Vector2.new(input.Position.X, input.Position.Y)

		-- 1. Se estiver definindo o ponto de mira da Torre Direcional ou saída do Portal Tático
		if PlacementState.TargetingMode and PlacementState.SelectedTowerId then
			local worldPt = screenToArenaGround(screenPos, false)
			CombatActionEvent:FireServer("SetTowerTargetPoint", {
				TowerId = PlacementState.SelectedTowerId,
				Kind = PlacementState.TargetingMode,
				Point = worldPt,
			})
			PlacementState.TargetingMode = nil
			playSfx("ui")
			return
		end

		-- 2. Se estiver posicionando torre no modo clique
		if PlacementState.ActiveTowerKey and input.UserInputType == Enum.UserInputType.MouseButton1 then
			updatePlacementVisuals(screenPos)
			commitTowerPlacementAtCurrentPos()
			return
		end

		-- 3. Verifica clique em torre já construída na arena 3D para abrir o Painel BTD6 de 3 Linhas
		local ray = Camera:ViewportPointToRay(screenPos.X, screenPos.Y)
		local arena = Workspace:FindFirstChild("QuarentenaZ_Arena")
		local towersFolder = arena and arena:FindFirstChild("Towers")
		if towersFolder then
			local params = RaycastParams.new()
			params.FilterType = Enum.RaycastFilterType.Include
			params.FilterDescendantsInstances = { towersFolder }
			local res = Workspace:Raycast(ray.Origin, ray.Direction * 350, params)
			if res and res.Instance then
				local model = res.Instance:FindFirstAncestorOfClass("Model")
				local tId = model and model:GetAttribute("TowerId")
				if type(tId) == "string" and _G.QuarentenaZ_SelectTower then
					PlacementState.SelectedTowerId = tId
					_G.QuarentenaZ_SelectTower(tId)
					playSfx("ui")
					return
				end
			end
		end
	end
end))

table.insert(CamState.Connections, UserInputService.InputChanged:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then
		local pos = Vector2.new(input.Position.X, input.Position.Y)
		if CamState.RightDragging then
			local cur = UserInputService:GetMouseLocation()
			local delta = cur - CamState.LastMousePos
			CamState.LastMousePos = cur
			CamState.TargetFocus += Vector3.new(-delta.X * 0.22, 0, -delta.Y * 0.22)
		end
		if PlacementState.ActiveTowerKey then
			updatePlacementVisuals(pos)
		end
	elseif input.UserInputType == Enum.UserInputType.MouseWheel then
		CamState.TargetHeight = math.clamp(CamState.TargetHeight - input.Position.Z * 10, 48, 165)
	end
end))

table.insert(CamState.Connections, UserInputService.InputEnded:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.MouseButton2 then
		CamState.RightDragging = false
	elseif input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
		-- Ao soltar o dedo/mouse durante o Drag & Drop da loja, constrói imediatamente no ponto válido!
		if PlacementState.ActiveTowerKey then
			local pos = Vector2.new(input.Position.X, input.Position.Y)
			updatePlacementVisuals(pos)
			commitTowerPlacementAtCurrentPos()
		end
	end
end))

-- Gestos Mobile Nativos: Pinch-to-Zoom e Pan com dois dedos
table.insert(CamState.Connections, UserInputService.TouchPinch:Connect(function(_touchPositions, scale: number, _velocity, state: Enum.UserInputState)
	if state == Enum.UserInputState.Begin then
		CamState.PinchStartHeight = CamState.TargetHeight
	elseif state == Enum.UserInputState.Change then
		CamState.TargetHeight = math.clamp(CamState.PinchStartHeight / math.max(0.35, scale), 48, 165)
	end
end))

-- Atualização suave da Câmera Tática 3D a cada frame
table.insert(CamState.Connections, RunService.RenderStepped:Connect(function(dt: number)
	Camera.CameraType = Enum.CameraType.Scriptable

	-- Teclas WASD / Setas para mover a câmera no PC
	local moveVec = Vector3.zero
	if UserInputService:IsKeyDown(Enum.KeyCode.W) or UserInputService:IsKeyDown(Enum.KeyCode.Up) then
		moveVec += Vector3.new(0, 0, -1)
	end
	if UserInputService:IsKeyDown(Enum.KeyCode.S) or UserInputService:IsKeyDown(Enum.KeyCode.Down) then
		moveVec += Vector3.new(0, 0, 1)
	end
	if UserInputService:IsKeyDown(Enum.KeyCode.A) or UserInputService:IsKeyDown(Enum.KeyCode.Left) then
		moveVec += Vector3.new(-1, 0, 0)
	end
	if UserInputService:IsKeyDown(Enum.KeyCode.D) or UserInputService:IsKeyDown(Enum.KeyCode.Right) then
		moveVec += Vector3.new(1, 0, 0)
	end
	if moveVec.Magnitude > 0 then
		CamState.TargetFocus += moveVec.Unit * (68 * dt)
	end

	CamState.TargetFocus = Vector3.new(
		math.clamp(CamState.TargetFocus.X, -85, 85),
		2,
		math.clamp(CamState.TargetFocus.Z, -55, 55)
	)
	CamState.Focus = CamState.Focus:Lerp(CamState.TargetFocus, math.clamp(dt * 10, 0, 1))
	CamState.Height += (CamState.TargetHeight - CamState.Height) * math.clamp(dt * 10, 0, 1)

	local shakeOffset = Vector3.zero
	if CamState.ShakeIntensity > 0.01 then
		shakeOffset = Vector3.new(
			(math.random() - 0.5) * CamState.ShakeIntensity,
			0,
			(math.random() - 0.5) * CamState.ShakeIntensity
		)
		CamState.ShakeIntensity = math.max(0, CamState.ShakeIntensity - dt * 3.5)
	end

	local pitchRad = math.rad(CamState.PitchDeg)
	local zBack = CamState.Height / math.tan(math.abs(pitchRad))
	local camPos = CamState.Focus + Vector3.new(0, CamState.Height, zBack) + shakeOffset
	Camera.CFrame = CFrame.lookAt(camPos, CamState.Focus + shakeOffset)
end))

-- Ponte Global para a Interface ScreenGui interagir com o controlador 3D
_G.QuarentenaZ_Client = {
	BeginTowerDrag = beginTowerDragOrPlace,
	ClearPlacement = clearPlacementPreview,
	PlaySfx = playSfx,
	ShowSelectedTowerRange = function(towerData: { [string]: any }?)
		if not towerData then
			PlacementState.SelectedTowerId = nil
			if not PlacementState.ActiveTowerKey then
				RangeRingPart.Transparency = 1
				ShadowZonesFolder:ClearAllChildren()
			end
			return
		end
		PlacementState.SelectedTowerId = towerData.Id
		local d = math.min(180, (towerData.Range or 30) * 2)
		RangeRingPart.Size = Vector3.new(0.18, d, d)
		RangeRingPart.CFrame = CFrame.new(towerData.Position + Vector3.new(0, 0.14, 0)) * CFrame.Angles(0, 0, math.rad(90))
		RangeRingPart.Color = Color3.fromRGB(56, 189, 248)
		RangeRingPart.Transparency = 0.62

		local def = GameConfig.Towers[towerData.Key]
		local arena = Workspace:FindFirstChild("QuarentenaZ_Arena")
		local barriersFolder = arena and arena:FindFirstChild("Barriers")
		if def and not LineOfSight3D.DoesTowerBypassLoS(def, towerData.PathLevels, towerData.IsParagon) then
			LineOfSight3D.RenderShadowZones3D(towerData.Position, towerData.Range, barriersFolder, ShadowZonesFolder)
		else
			ShadowZonesFolder:ClearAllChildren()
		end
	end,
	StartTargetPick = function(towerId: string, kind: string)
		PlacementState.SelectedTowerId = towerId
		PlacementState.TargetingMode = kind
	end,
}
