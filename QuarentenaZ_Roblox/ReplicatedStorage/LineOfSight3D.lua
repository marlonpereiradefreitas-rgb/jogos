--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — MOTOR DE LINHA DE VISÃO 3D (WORKSPACE:RAYCAST)
-- Local no Roblox Studio: ReplicatedStorage > LineOfSight3D (ModuleScript)
-- Implementa:
--  1. Detecção Física 3D com Workspace:Raycast contra Pilares, Vagões e Muros
--  2. Interceptação de Feixe Laser 3D da Metralhadora Direcional
--  3. Projeção Visual 3D da Zona de Sombra (Visão Bloqueada) no chão da arena
--  4. Contorno Tático por Upgrades de Tier 4+ (Mira Térmica / Satélite) ou Ascensão
-- ============================================================================

local Workspace = game:GetService("Workspace")

local LineOfSight3D = {}

-- Verifica se a torre possui upgrade que contorna barreiras físicas de visão
function LineOfSight3D.DoesTowerBypassLoS(towerDef: { [string]: any }, pathLevels: { number }?, isParagon: boolean?): boolean
	if not towerDef.LineOfSightBlocked then
		return true
	end
	if isParagon then
		return true
	end
	local lv = pathLevels or { 0, 0, 0 }
	-- Linha 3 (Tecnologia & Óptica) Tier 4+ concede Mira Térmica Orbital / Satélite Omnisciente
	if (lv[3] or 0) >= 4 then
		return true
	end
	return false
end

-- Executa Workspace:Raycast entre a torre e o alvo verificando apenas a pasta Barriers
function LineOfSight3D.HasLineOfSight3D(
	originPos: Vector3,
	targetPos: Vector3,
	barriersFolder: Instance?,
	bypassLoS: boolean?
): (boolean, Instance?)
	if bypassLoS or not barriersFolder then
		return true, nil
	end

	local children = barriersFolder:GetChildren()
	if #children == 0 then
		return true, nil
	end

	local rayOrigin = originPos + Vector3.new(0, 2.8, 0)
	local rayTarget = targetPos + Vector3.new(0, 2.4, 0)
	local direction = rayTarget - rayOrigin
	if direction.Magnitude < 0.5 then
		return true, nil
	end

	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Include
	params.FilterDescendantsInstances = { barriersFolder }
	params.IgnoreWater = true

	local result = Workspace:Raycast(rayOrigin, direction, params)
	if result and result.Instance then
		return false, result.Instance
	end
	return true, nil
end

-- Calcula o ponto final exato do Feixe Laser 3D da Torre Direcional (para na barreira se bloqueado)
function LineOfSight3D.GetDirectionalBeamEnd3D(
	originPos: Vector3,
	aimPos: Vector3,
	maxRange: number,
	barriersFolder: Instance?,
	bypassLoS: boolean?
): (Vector3, boolean)
	local start = originPos + Vector3.new(0, 2.5, 0)
	local flatAim = Vector3.new(aimPos.X, start.Y, aimPos.Z)
	local dirVec = flatAim - start
	local unitDir = if dirVec.Magnitude > 0.01 then dirVec.Unit else Vector3.new(0, 0, -1)
	local fullRay = unitDir * maxRange

	if not bypassLoS and barriersFolder and #barriersFolder:GetChildren() > 0 then
		local params = RaycastParams.new()
		params.FilterType = Enum.RaycastFilterType.Include
		params.FilterDescendantsInstances = { barriersFolder }
		local hit = Workspace:Raycast(start, fullRay, params)
		if hit then
			return hit.Position, true
		end
	end

	return start + fullRay, false
end

-- Projeta visualmente no chão 3D as Zonas de Sombra Bloqueadas atrás das barreiras próximas
function LineOfSight3D.RenderShadowZones3D(
	originPos: Vector3,
	range: number,
	barriersFolder: Instance?,
	shadowFolder: Folder
)
	shadowFolder:ClearAllChildren()
	if not barriersFolder then
		return
	end

	local maxR = math.clamp(range, 20, 130)
	for _, item in ipairs(barriersFolder:GetChildren()) do
		if item:IsA("BasePart") and item:GetAttribute("IsBarrier") then
			local bPos = Vector3.new(item.Position.X, 2.15, item.Position.Z)
			local tPos = Vector3.new(originPos.X, 2.15, originPos.Z)
			local delta = bPos - tPos
			local dist = delta.Magnitude
			local bRadius = math.max(item.Size.X, item.Size.Z) * 0.5

			if dist > bRadius + 1 and dist < maxR then
				local shadowLen = math.max(12, maxR - dist)
				local dir = delta.Unit
				local shadowCenter = bPos + dir * (shadowLen * 0.5)
				local shadowWidth = math.clamp(bRadius * 2.2 * ((dist + shadowLen * 0.5) / math.max(4, dist)), bRadius * 2, 42)

				local shadowSlab = Instance.new("Part")
				shadowSlab.Name = "BlockedLoSShadow"
				shadowSlab.Anchored = true
				shadowSlab.CanCollide = false
				shadowSlab.CanQuery = false
				shadowSlab.CanTouch = false
				shadowSlab.CastShadow = false
				shadowSlab.Material = Enum.Material.Neon
				shadowSlab.Color = Color3.fromRGB(239, 68, 68)
				shadowSlab.Transparency = 0.68
				shadowSlab.Size = Vector3.new(shadowWidth, 0.14, shadowLen)
				shadowSlab.CFrame = CFrame.lookAt(shadowCenter, shadowCenter + dir)
				shadowSlab.Parent = shadowFolder
			end
		end
	end
end

return LineOfSight3D
