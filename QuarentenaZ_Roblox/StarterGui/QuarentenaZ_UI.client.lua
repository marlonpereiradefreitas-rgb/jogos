--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — INTERFACE SCI-FI RESPONSIVA (SCREENGUI PC & MOBILE)
-- Local no Roblox Studio: StarterGui > QuarentenaZ_UI (LocalScript)
-- Construída 100% com UIAspectRatioConstraint, UISizeConstraint e UIListLayout:
--  1. Topbar Tática Flutuante (Vida, Moedas, Onda, Zumbis, Velocidade 1x/2x/3x e Modais)
--  2. Loja Lateral Retrátil das 22 Torres com Drag & Drop BTD6 (retrai ao arrastar no mobile)
--  3. Painel de Inspeção BTD6 com 3 Linhas de Upgrade, Ícones Circulares, Prioridade e Ascensão
--  4. Mini-Janela Co-op Retrátil (Doação 25% / 50% / 100% do saldo e Pings Táticos 3D)
--  5. Modais Sci-Fi: Salas Privadas Co-op (Código sem 0/O/1/I), Comandantes/Doutrina/Bestiário e Top Global
-- ============================================================================

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local LocalPlayer = Players.LocalPlayer
local PlayerGui = LocalPlayer:WaitForChild("PlayerGui")

local GameConfig = require(ReplicatedStorage:WaitForChild("GameConfig"))
local remotesFolder = ReplicatedStorage:WaitForChild("QuarentenaZ_Remotes") :: Folder

local CombatActionEvent = remotesFolder:WaitForChild("CombatActionEvent") :: RemoteEvent
local StateSyncEvent = remotesFolder:WaitForChild("StateSyncEvent") :: RemoteEvent
local ProfileSyncEvent = remotesFolder:WaitForChild("ProfileSyncEvent") :: RemoteEvent
local MetaActionEvent = remotesFolder:WaitForChild("MetaActionEvent") :: RemoteEvent
local CoopRoomEvent = remotesFolder:WaitForChild("CoopRoomEvent") :: RemoteEvent
local GetLeaderboardFunc = remotesFolder:WaitForChild("GetLeaderboardFunc") :: RemoteFunction

-- Estado Local Sincronizado
local LatestMatchSnapshot: { [string]: any } = {
	BaseLife = 100,
	MaxBaseLife = 100,
	Wave = 0,
	WaveActive = false,
	RemainingZombies = 0,
	GameSpeed = 1,
	Players = {},
	Towers = {},
}
local LatestProfile: { [string]: any } = {
	AccountLevel = 1,
	BioCells = 3,
	BestWave = 0,
	TotalKills = 0,
	ActiveCommander = "vance",
	CommanderXp = { vance = 0, helena = 0, kael = 0 },
	DoctrinePerks = {},
}
local SelectedTowerId: string? = nil
local ShopOpen = not UserInputService.TouchEnabled

-- Helpers Visuais Sci-Fi
local C_BG_DARK = Color3.fromRGB(11, 17, 29)
local C_BG_CARD = Color3.fromRGB(17, 25, 40)
local C_NEON_CYAN = Color3.fromRGB(56, 189, 248)
local C_NEON_GREEN = Color3.fromRGB(16, 185, 129)
local C_NEON_GOLD = Color3.fromRGB(250, 204, 21)
local C_NEON_RED = Color3.fromRGB(239, 68, 68)
local C_TEXT_MAIN = Color3.fromRGB(241, 245, 249)
local C_TEXT_SUB = Color3.fromRGB(148, 163, 184)

local function styleFrame(frame: GuiObject, bgColor: Color3, strokeColor: Color3?, radius: number?)
	frame.BackgroundColor3 = bgColor
	frame.BorderSizePixel = 0
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, radius or 8)
	c.Parent = frame
	if strokeColor then
		local s = Instance.new("UIStroke")
		s.Color = strokeColor
		s.Thickness = 1.4
		s.Transparency = 0.25
		s.Parent = frame
	end
end

local function makeButton(parent: Instance, text: string, bgColor: Color3, strokeColor: Color3?, size: UDim2): TextButton
	local btn = Instance.new("TextButton")
	btn.Size = size
	btn.Text = text
	btn.TextColor3 = C_TEXT_MAIN
	btn.Font = Enum.Font.GothamBold
	btn.TextSize = 13
	btn.AutoButtonColor = true
	styleFrame(btn, bgColor, strokeColor, 7)
	btn.Parent = parent
	return btn
end

-- ============================================================================
-- 1. CRIAÇÃO DA SCREENGUI PRINCIPAL
-- ============================================================================
local existingGui = PlayerGui:FindFirstChild("QuarentenaZ_ScreenGui")
if existingGui then
	existingGui:Destroy()
end

local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = "QuarentenaZ_ScreenGui"
ScreenGui.ResetOnSpawn = false
ScreenGui.IgnoreGuiInset = true
ScreenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
ScreenGui.Parent = PlayerGui

-- Banner de Toast e Alertas Climáticos
local ToastLabel = Instance.new("TextLabel")
ToastLabel.Name = "ToastBanner"
ToastLabel.Size = UDim2.new(0.46, 0, 0, 36)
ToastLabel.Position = UDim2.new(0.27, 0, 0, 56)
ToastLabel.BackgroundTransparency = 0.1
ToastLabel.TextColor3 = C_TEXT_MAIN
ToastLabel.Font = Enum.Font.GothamBlack
ToastLabel.TextSize = 14
ToastLabel.Visible = false
styleFrame(ToastLabel, C_BG_DARK, C_NEON_CYAN, 8)
ToastLabel.Parent = ScreenGui

_G.QuarentenaZ_ShowToast = function(msg: string, kind: string?)
	ToastLabel.Text = tostring(msg)
	local stroke = ToastLabel:FindFirstChildOfClass("UIStroke")
	if stroke then
		stroke.Color = if kind == "bad" then C_NEON_RED else C_NEON_GREEN
	end
	ToastLabel.Visible = true
	task.delay(3.2, function()
		ToastLabel.Visible = false
	end)
end

_G.QuarentenaZ_ShowWeatherBanner = function(wDef: { [string]: any })
	_G.QuarentenaZ_ShowToast("🌩️ " .. tostring(wDef.Name) .. ": " .. tostring(wDef.Description), "good")
end

-- ============================================================================
-- 2. TOPBAR TÁTICA FLUTUANTE (ESTILO BTD6)
-- ============================================================================
local Topbar = Instance.new("Frame")
Topbar.Name = "Topbar"
Topbar.Size = UDim2.new(1, -16, 0, 40)
Topbar.Position = UDim2.fromOffset(8, 6)
Topbar.BackgroundTransparency = 1
Topbar.Parent = ScreenGui

local topConstraint = Instance.new("UISizeConstraint")
topConstraint.MinSize = Vector2.new(320, 34)
topConstraint.MaxSize = Vector2.new(1920, 44)
topConstraint.Parent = Topbar

local TopLayout = Instance.new("UIListLayout")
TopLayout.FillDirection = Enum.FillDirection.Horizontal
TopLayout.HorizontalAlignment = Enum.HorizontalAlignment.Left
TopLayout.VerticalAlignment = Enum.VerticalAlignment.Center
TopLayout.Padding = UDim.new(0, 6)
TopLayout.Parent = Topbar

local function makeStatPill(text: string, strokeCol: Color3, width: number): TextLabel
	local lbl = Instance.new("TextLabel")
	lbl.Size = UDim2.fromOffset(width, 32)
	lbl.Text = text
	lbl.TextColor3 = C_TEXT_MAIN
	lbl.Font = Enum.Font.GothamBlack
	lbl.TextSize = 13
	styleFrame(lbl, C_BG_DARK, strokeCol, 7)
	lbl.Parent = Topbar
	return lbl
end

local LifePill = makeStatPill("❤️ 100", C_NEON_GREEN, 86)
local CoinsPill = makeStatPill("💰 $650", C_NEON_GOLD, 98)
local WavePill = makeStatPill("🌊 0 / 40", C_NEON_CYAN, 94)
local ZombiesPill = makeStatPill("🧟 0", C_NEON_GREEN, 76)

local BtnStartWave = makeButton(Topbar, "▶ INICIAR ONDA", Color3.fromRGB(6, 95, 70), C_NEON_GREEN, UDim2.fromOffset(128, 32))
local BtnSpeed = makeButton(Topbar, "⚡ 1x", C_BG_CARD, C_NEON_CYAN, UDim2.fromOffset(56, 32))
local BtnCoopModal = makeButton(Topbar, "🤝 CO-OP", C_BG_CARD, C_NEON_CYAN, UDim2.fromOffset(84, 32))
local BtnMetaModal = makeButton(Topbar, "🎖 COMANDANTES", C_BG_CARD, Color3.fromRGB(168, 85, 247), UDim2.fromOffset(128, 32))
local BtnRankModal = makeButton(Topbar, "👑 TOP GLOBAL", C_BG_CARD, C_NEON_GOLD, UDim2.fromOffset(116, 32))

BtnStartWave.MouseButton1Click:Connect(function()
	CombatActionEvent:FireServer("StartWave")
end)

BtnSpeed.MouseButton1Click:Connect(function()
	local nextSpd = (LatestMatchSnapshot.GameSpeed % 3) + 1
	CombatActionEvent:FireServer("SetGameSpeed", nextSpd)
end)

-- ============================================================================
-- 3. MINI-JANELA CO-OP RETRÁTIL (DOAÇÃO 25% / 50% / 100% E PINGS 3D)
-- ============================================================================
local CoopHudFrame = Instance.new("Frame")
CoopHudFrame.Name = "CoopHudWidget"
CoopHudFrame.Size = UDim2.fromOffset(220, 176)
CoopHudFrame.Position = UDim2.fromOffset(8, 52)
styleFrame(CoopHudFrame, C_BG_DARK, C_NEON_CYAN, 10)
CoopHudFrame.Parent = ScreenGui

local CoopHudToggle = makeButton(CoopHudFrame, "🤝 ESQUADRÃO CO-OP (DOAR %)", C_BG_CARD, C_NEON_CYAN, UDim2.new(1, -8, 0, 28))
CoopHudToggle.Position = UDim2.fromOffset(4, 4)

local CoopHudBody = Instance.new("Frame")
CoopHudBody.Size = UDim2.new(1, -8, 1, -36)
CoopHudBody.Position = UDim2.fromOffset(4, 34)
CoopHudBody.BackgroundTransparency = 1
CoopHudBody.Parent = CoopHudFrame

local CoopAllyList = Instance.new("ScrollingFrame")
CoopAllyList.Size = UDim2.new(1, 0, 0, 96)
CoopAllyList.BackgroundTransparency = 1
CoopAllyList.ScrollBarThickness = 4
CoopAllyList.CanvasSize = UDim2.new(0, 0, 0, 0)
CoopAllyList.AutomaticCanvasSize = Enum.AutomaticSize.Y
CoopAllyList.Parent = CoopHudBody

local AllyLayout = Instance.new("UIListLayout")
AllyLayout.Padding = UDim.new(0, 4)
AllyLayout.Parent = CoopAllyList

-- Botões de Ping Tático 3D
local PingRow = Instance.new("Frame")
PingRow.Size = UDim2.new(1, 0, 0, 32)
PingRow.Position = UDim2.fromOffset(0, 102)
PingRow.BackgroundTransparency = 1
PingRow.Parent = CoopHudBody

local PingLayout = Instance.new("UIListLayout")
PingLayout.FillDirection = Enum.FillDirection.Horizontal
PingLayout.Padding = UDim.new(0, 4)
PingLayout.Parent = PingRow

for _, pInfo in ipairs({
	{ Label = "⚠ Alerta", Kind = "PERIGO" },
	{ Label = "🎯 Focar", Kind = "FOCAR ALVO" },
	{ Label = "🌀 Combo", Kind = "COMBO PORTAL" },
}) do
	local pBtn = makeButton(PingRow, pInfo.Label, C_BG_CARD, C_NEON_CYAN, UDim2.new(0.32, 0, 1, 0))
	pBtn.TextSize = 11
	pBtn.MouseButton1Click:Connect(function()
		CombatActionEvent:FireServer("SendPing", {
			Position = Vector3.new(0, 2, 0),
			Kind = pInfo.Kind,
		})
	end)
end

local coopCollapsed = UserInputService.TouchEnabled
local function applyCoopCollapse()
	CoopHudBody.Visible = not coopCollapsed
	CoopHudFrame.Size = if coopCollapsed then UDim2.fromOffset(210, 36) else UDim2.fromOffset(220, 176)
end
applyCoopCollapse()

CoopHudToggle.MouseButton1Click:Connect(function()
	coopCollapsed = not coopCollapsed
	applyCoopCollapse()
end)

local function refreshCoopAllyDonationRows()
	for _, ch in ipairs(CoopAllyList:GetChildren()) do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end

	local allies = {}
	for _, p in ipairs(LatestMatchSnapshot.Players or {}) do
		if p.UserId ~= LocalPlayer.UserId then
			table.insert(allies, p)
		end
	end

	if #allies == 0 then
		local empty = Instance.new("TextLabel")
		empty.Size = UDim2.new(1, 0, 0, 32)
		empty.BackgroundTransparency = 1
		empty.Text = "Aguardando aliados na sala...\nUse 🤝 CO-OP para convidar!"
		empty.TextColor3 = C_TEXT_SUB
		empty.Font = Enum.Font.Gotham
		empty.TextSize = 11
		empty.Parent = CoopAllyList
		return
	end

	for _, ally in ipairs(allies) do
		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, -4, 0, 46)
		styleFrame(row, C_BG_CARD, nil, 6)
		row.Parent = CoopAllyList

		local nameLbl = Instance.new("TextLabel")
		nameLbl.Size = UDim2.new(1, -8, 0, 18)
		nameLbl.Position = UDim2.fromOffset(4, 2)
		nameLbl.BackgroundTransparency = 1
		nameLbl.Text = string.format("P%d · %s ($%d)", ally.Slot or 2, ally.DisplayName, ally.Coins or 0)
		nameLbl.TextColor3 = C_TEXT_MAIN
		nameLbl.Font = Enum.Font.GothamBold
		nameLbl.TextSize = 11
		nameLbl.TextXAlignment = Enum.TextXAlignment.Left
		nameLbl.Parent = row

		for idx, pct in ipairs({ 0.25, 0.50, 1.00 }) do
			local dBtn = makeButton(
				row,
				tostring(math.floor(pct * 100)) .. "%",
				Color3.fromRGB(6, 78, 59),
				C_NEON_GREEN,
				UDim2.new(0.30, 0, 0, 22)
			)
			dBtn.Position = UDim2.new((idx - 1) * 0.33 + 0.02, 0, 0, 21)
			dBtn.TextSize = 11
			dBtn.MouseButton1Click:Connect(function()
				CombatActionEvent:FireServer("DonateCoins", {
					TargetUserId = ally.UserId,
					Percentage = pct,
				})
			end)
		end
	end
end

-- ============================================================================
-- 4. GAVETA LATERAL RETRÁTIL DAS 22 TORRES (DRAG & DROP BTD6)
-- ============================================================================
local BtnToggleShop = makeButton(ScreenGui, "🗼 TORRES", Color3.fromRGB(6, 78, 59), C_NEON_GREEN, UDim2.fromOffset(108, 36))
BtnToggleShop.Position = UDim2.new(1, -116, 0, 52)

local ShopDrawer = Instance.new("Frame")
ShopDrawer.Name = "TowerShopDrawer"
ShopDrawer.Size = UDim2.new(0, 240, 1, -104)
ShopDrawer.Position = UDim2.new(1, -248, 0, 92)
styleFrame(ShopDrawer, C_BG_DARK, C_NEON_CYAN, 10)
ShopDrawer.Visible = ShopOpen
ShopDrawer.Parent = ScreenGui

local ShopScroll = Instance.new("ScrollingFrame")
ShopScroll.Size = UDim2.new(1, -12, 1, -12)
ShopScroll.Position = UDim2.fromOffset(6, 6)
ShopScroll.BackgroundTransparency = 1
ShopScroll.ScrollBarThickness = 5
ShopScroll.CanvasSize = UDim2.new(0, 0, 0, 0)
ShopScroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
ShopScroll.Parent = ShopDrawer

local ShopGrid = Instance.new("UIGridLayout")
ShopGrid.CellSize = UDim2.fromOffset(106, 74)
ShopGrid.CellPadding = UDim2.fromOffset(6, 6)
ShopGrid.SortOrder = Enum.SortOrder.LayoutOrder
ShopGrid.Parent = ShopScroll

for orderIdx, tKey in ipairs(GameConfig.TowerOrder) do
	local def = GameConfig.Towers[tKey]
	if def then
		local card = Instance.new("TextButton")
		card.Name = "Card_" .. tKey
		card.LayoutOrder = orderIdx
		card.Text = ""
		styleFrame(card, C_BG_CARD, def.PrimaryColor, 8)
		card.Parent = ShopScroll

		local aspect = Instance.new("UIAspectRatioConstraint")
		aspect.AspectRatio = 1.43
		aspect.Parent = card

		local dot = Instance.new("Frame")
		dot.Size = UDim2.fromOffset(14, 14)
		dot.Position = UDim2.fromOffset(8, 8)
		styleFrame(dot, def.PrimaryColor, nil, 7)
		dot.Parent = card

		local title = Instance.new("TextLabel")
		title.Size = UDim2.new(1, -12, 0, 30)
		title.Position = UDim2.fromOffset(6, 22)
		title.BackgroundTransparency = 1
		title.Text = def.Name
		title.TextColor3 = C_TEXT_MAIN
		title.Font = Enum.Font.GothamBold
		title.TextSize = 11
		title.TextWrapped = true
		title.Parent = card

		local costLbl = Instance.new("TextLabel")
		costLbl.Size = UDim2.new(1, -12, 0, 16)
		costLbl.Position = UDim2.fromOffset(6, 52)
		costLbl.BackgroundTransparency = 1
		costLbl.Text = "$" .. tostring(def.Cost)
		costLbl.TextColor3 = C_NEON_GOLD
		costLbl.Font = Enum.Font.GothamBlack
		costLbl.TextSize = 12
		costLbl.Parent = card

		-- Suporte Híbrido: Pressionar e Arrastar (Drag & Drop BTD6) ou Clicar
		card.InputBegan:Connect(function(input: InputObject)
			if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
				if _G.QuarentenaZ_Client and _G.QuarentenaZ_Client.BeginTowerDrag then
					_G.QuarentenaZ_Client.BeginTowerDrag(tKey)
				end
				-- No mobile, recolhe a gaveta automaticamente ao iniciar o arrasto para liberar 100% da visão 3D
				if UserInputService.TouchEnabled then
					ShopOpen = false
					ShopDrawer.Visible = false
				end
			end
		end)
	end
end

BtnToggleShop.MouseButton1Click:Connect(function()
	ShopOpen = not ShopOpen
	ShopDrawer.Visible = ShopOpen
end)

-- ============================================================================
-- 5. PAINEL BTD6 DE INSPEÇÃO E 3 LINHAS DE UPGRADE (COM ÍCONES CIRCULARES)
-- ============================================================================
local InspectorFrame = Instance.new("Frame")
InspectorFrame.Name = "TowerInspector"
InspectorFrame.Size = UDim2.fromOffset(310, 350)
InspectorFrame.Position = UDim2.new(0, 8, 1, -358)
styleFrame(InspectorFrame, C_BG_DARK, C_NEON_CYAN, 10)
InspectorFrame.Visible = false
InspectorFrame.Parent = ScreenGui

local InspTitle = Instance.new("TextLabel")
InspTitle.Size = UDim2.new(1, -44, 0, 24)
InspTitle.Position = UDim2.fromOffset(10, 6)
InspTitle.BackgroundTransparency = 1
InspTitle.Text = "TORRE SELECIONADA"
InspTitle.TextColor3 = C_NEON_CYAN
InspTitle.Font = Enum.Font.GothamBlack
InspTitle.TextSize = 14
InspTitle.TextXAlignment = Enum.TextXAlignment.Left
InspTitle.Parent = InspectorFrame

local BtnCloseInsp = makeButton(InspectorFrame, "✕", C_BG_CARD, C_NEON_RED, UDim2.fromOffset(26, 24))
BtnCloseInsp.Position = UDim2.new(1, -32, 0, 6)

local InspSub = Instance.new("TextLabel")
InspSub.Size = UDim2.new(1, -20, 0, 18)
InspSub.Position = UDim2.fromOffset(10, 30)
InspSub.BackgroundTransparency = 1
InspSub.Text = "Dono: Comandante · Abates: 0"
InspSub.TextColor3 = C_TEXT_SUB
InspSub.Font = Enum.Font.GothamBold
InspSub.TextSize = 11
InspSub.TextXAlignment = Enum.TextXAlignment.Left
InspSub.Parent = InspectorFrame

-- Seletor de Prioridade de Alvo
local PrioRow = Instance.new("Frame")
PrioRow.Size = UDim2.new(1, -16, 0, 26)
PrioRow.Position = UDim2.fromOffset(8, 52)
PrioRow.BackgroundTransparency = 1
PrioRow.Parent = InspectorFrame

local PrioLayout = Instance.new("UIListLayout")
PrioLayout.FillDirection = Enum.FillDirection.Horizontal
PrioLayout.Padding = UDim.new(0, 4)
PrioLayout.Parent = PrioRow

local PrioButtons: { [string]: TextButton } = {}
for _, pKey in ipairs(GameConfig.Match.Priorities) do
	local pb = makeButton(PrioRow, GameConfig.Match.PriorityLabels[pKey], C_BG_CARD, C_NEON_CYAN, UDim2.new(0.24, 0, 1, 0))
	pb.TextSize = 10
	PrioButtons[pKey] = pb
	pb.MouseButton1Click:Connect(function()
		if SelectedTowerId then
			CombatActionEvent:FireServer("SetPriority", { TowerId = SelectedTowerId, Priority = pKey })
		end
	end)
end

-- Container das 3 Linhas de Evolução com Ícones Circulares
local PathsContainer = Instance.new("Frame")
PathsContainer.Size = UDim2.new(1, -16, 0, 186)
PathsContainer.Position = UDim2.fromOffset(8, 84)
PathsContainer.BackgroundTransparency = 1
PathsContainer.Parent = InspectorFrame

local PathsLayout = Instance.new("UIListLayout")
PathsLayout.Padding = UDim.new(0, 6)
PathsLayout.Parent = PathsContainer

-- Rodapé do Painel: Habilidade Ativa, Mira/Portal, Ascensão e Vender
local ActionRow = Instance.new("Frame")
ActionRow.Size = UDim2.new(1, -16, 0, 66)
ActionRow.Position = UDim2.fromOffset(8, 276)
ActionRow.BackgroundTransparency = 1
ActionRow.Parent = InspectorFrame

local BtnAbility = makeButton(ActionRow, "⚡ HABILIDADE", Color3.fromRGB(88, 28, 135), Color3.fromRGB(192, 132, 252), UDim2.new(0.48, 0, 0, 28))
local BtnAimOrExit = makeButton(ActionRow, "🎯 TRAVAR MIRA", C_BG_CARD, C_NEON_CYAN, UDim2.new(0.48, 0, 0, 28))
BtnAimOrExit.Position = UDim2.new(0.52, 0, 0, 0)

local BtnAscend = makeButton(ActionRow, "◆ ASCENDER (3x T5)", Color3.fromRGB(120, 53, 15), C_NEON_GOLD, UDim2.new(0.48, 0, 0, 28))
BtnAscend.Position = UDim2.new(0, 0, 0, 34)

local BtnSell = makeButton(ActionRow, "♻ VENDER", Color3.fromRGB(127, 29, 29), C_NEON_RED, UDim2.new(0.48, 0, 0, 28))
BtnSell.Position = UDim2.new(0.52, 0, 0, 34)

local function refreshInspectorPanel()
	if not SelectedTowerId then
		InspectorFrame.Visible = false
		return
	end
	local tData = LatestMatchSnapshot.Towers and LatestMatchSnapshot.Towers[SelectedTowerId]
	if not tData then
		SelectedTowerId = nil
		InspectorFrame.Visible = false
		if _G.QuarentenaZ_Client then
			_G.QuarentenaZ_Client.ShowSelectedTowerRange(nil)
		end
		return
	end

	InspectorFrame.Visible = true
	if _G.QuarentenaZ_Client then
		_G.QuarentenaZ_Client.ShowSelectedTowerRange(tData)
	end

	local def = GameConfig.Towers[tData.Key]
	local isMine = (tData.OwnerUserId == LocalPlayer.UserId)
	local maxTier = math.max(tData.PathLevels[1] or 0, tData.PathLevels[2] or 0, tData.PathLevels[3] or 0)
	local badge = if tData.IsParagon then " [ASCENDIDA]" else string.format(" [T%d]", maxTier)

	InspTitle.Text = def.Name .. badge
	InspSub.Text = string.format(
		"Comando: %s %s · Abates: %d",
		tData.OwnerName,
		if isMine then "(VOCÊ)" else "🔒 (ALIADO)",
		tData.Kills or 0
	)

	for pKey, btn in pairs(PrioButtons) do
		btn.BackgroundColor3 = if tData.Priority == pKey then Color3.fromRGB(2, 132, 199) else C_BG_CARD
	end

	for _, ch in ipairs(PathsContainer:GetChildren()) do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end

	for pathIdx = 1, 3 do
		local pDef = GameConfig.UpgradePaths[pathIdx]
		local curLv = tData.PathLevels[pathIdx] or 0
		local nextTier = pDef.Tiers[curLv + 1]

		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, 0, 0, 56)
		styleFrame(row, C_BG_CARD, pDef.Accent, 8)
		row.Parent = PathsContainer

		-- Ícone Circular Estilo BTD6
		local circle = Instance.new("Frame")
		circle.Size = UDim2.fromOffset(38, 38)
		circle.Position = UDim2.fromOffset(8, 9)
		styleFrame(circle, pDef.Accent, nil, 19)
		circle.Parent = row

		local cTxt = Instance.new("TextLabel")
		cTxt.Size = UDim2.fromScale(1, 1)
		cTxt.BackgroundTransparency = 1
		cTxt.Text = tostring(curLv) .. "/5"
		cTxt.TextColor3 = Color3.fromRGB(9, 14, 24)
		cTxt.Font = Enum.Font.GothamBlack
		cTxt.TextSize = 12
		cTxt.Parent = circle

		local infoLbl = Instance.new("TextLabel")
		infoLbl.Size = UDim2.new(1, -142, 0, 44)
		infoLbl.Position = UDim2.fromOffset(52, 6)
		infoLbl.BackgroundTransparency = 1
		infoLbl.TextXAlignment = Enum.TextXAlignment.Left
		infoLbl.TextWrapped = true
		infoLbl.Font = Enum.Font.GothamBold
		infoLbl.TextSize = 11
		infoLbl.TextColor3 = C_TEXT_MAIN
		infoLbl.Text = if tData.IsParagon
			then (pDef.Name .. "\n★ ASCENSÃO SUPREMA")
			elseif nextTier then string.format("%s: %s\n%s", pDef.Name, nextTier.Name, nextTier.Desc)
			else (pDef.Name .. "\n✔ NÍVEL MÁXIMO (T5)")
		infoLbl.Parent = row

		if isMine and not tData.IsParagon and nextTier then
			local cost = math.floor(def.Cost * nextTier.CostMult)
			local uBtn = makeButton(row, "UP\n$" .. tostring(cost), Color3.fromRGB(6, 78, 59), C_NEON_GREEN, UDim2.fromOffset(76, 42))
			uBtn.Position = UDim2.new(1, -82, 0, 7)
			uBtn.TextSize = 11
			uBtn.MouseButton1Click:Connect(function()
				CombatActionEvent:FireServer("UpgradeTower", {
					TowerId = tData.Id,
					PathIndex = pathIdx,
				})
			end)
		end
	end

	-- Botões de Ação
	BtnAbility.Visible = (def.Ability ~= nil) and isMine
	if def.Ability then
		local cd = tData.AbilityCooldown or 0
		BtnAbility.Text = if cd > 0
			then string.format("⏳ %ds", cd)
			else string.format("⚡ %s ($%d)", def.Ability.Name, def.Ability.Cost)
	end

	BtnAimOrExit.Visible = isMine and (def.DirectionalAim == true or def.HasPortalExit == true)
	BtnAimOrExit.Text = if def.HasPortalExit then "🌀 SAÍDA PORTAL" else "🎯 TRAVAR MIRA"

	BtnAscend.Visible = isMine and not tData.IsParagon and maxTier >= 5
	local refund = math.floor((tData.TotalSpent or def.Cost) * 0.70)
	BtnSell.Visible = isMine
	BtnSell.Text = "♻ VENDER ($" .. tostring(refund) .. ")"
end

_G.QuarentenaZ_SelectTower = function(towerId: string?)
	SelectedTowerId = towerId
	refreshInspectorPanel()
end

BtnCloseInsp.MouseButton1Click:Connect(function()
	SelectedTowerId = nil
	refreshInspectorPanel()
end)

BtnAbility.MouseButton1Click:Connect(function()
	if SelectedTowerId then
		CombatActionEvent:FireServer("TriggerAbility", SelectedTowerId)
	end
end)

BtnAimOrExit.MouseButton1Click:Connect(function()
	if not SelectedTowerId then
		return
	end
	local tData = LatestMatchSnapshot.Towers and LatestMatchSnapshot.Towers[SelectedTowerId]
	local def = tData and GameConfig.Towers[tData.Key]
	if def and _G.QuarentenaZ_Client then
		local kind = if def.HasPortalExit then "PortalExit" else "AimPoint"
		_G.QuarentenaZ_Client.StartTargetPick(SelectedTowerId, kind)
		_G.QuarentenaZ_ShowToast("Toque ou clique em um ponto da arena 3D para definir o alvo!", "good")
	end
end)

BtnAscend.MouseButton1Click:Connect(function()
	if SelectedTowerId then
		CombatActionEvent:FireServer("AscendTower", SelectedTowerId)
	end
end)

BtnSell.MouseButton1Click:Connect(function()
	if SelectedTowerId then
		CombatActionEvent:FireServer("SellTower", SelectedTowerId)
		SelectedTowerId = nil
		refreshInspectorPanel()
	end
end)

-- ============================================================================
-- 6. MODAL DE SALAS PRIVADAS CO-OP (MEMORYSTORESERVICE · CÓDIGO SEM 0/O/1/I)
-- ============================================================================
local CoopModal = Instance.new("Frame")
CoopModal.Size = UDim2.fromOffset(480, 340)
CoopModal.Position = UDim2.new(0.5, -240, 0.5, -170)
styleFrame(CoopModal, C_BG_DARK, C_NEON_CYAN, 12)
CoopModal.Visible = false
CoopModal.Parent = ScreenGui

local CoopTitle = Instance.new("TextLabel")
CoopTitle.Size = UDim2.new(1, -24, 0, 28)
CoopTitle.Position = UDim2.fromOffset(12, 10)
CoopTitle.BackgroundTransparency = 1
CoopTitle.Text = "🤝 CENTRAL DE SALAS PRIVADAS CO-OP (2 A 4 JOGADORES)"
CoopTitle.TextColor3 = C_NEON_CYAN
CoopTitle.Font = Enum.Font.GothamBlack
CoopTitle.TextSize = 14
CoopTitle.TextXAlignment = Enum.TextXAlignment.Left
CoopTitle.Parent = CoopModal

local BtnCloseCoop = makeButton(CoopModal, "✕", C_BG_CARD, C_NEON_RED, UDim2.fromOffset(28, 26))
BtnCloseCoop.Position = UDim2.new(1, -36, 0, 10)
BtnCloseCoop.MouseButton1Click:Connect(function()
	CoopModal.Visible = false
end)

local RoomCodeLabel = Instance.new("TextLabel")
RoomCodeLabel.Size = UDim2.new(1, -24, 0, 38)
RoomCodeLabel.Position = UDim2.fromOffset(12, 46)
styleFrame(RoomCodeLabel, C_BG_CARD, C_NEON_GREEN, 8)
RoomCodeLabel.Text = "CÓDIGO DA SALA: (CLIQUE EM CRIAR SALA)"
RoomCodeLabel.TextColor3 = C_NEON_GOLD
RoomCodeLabel.Font = Enum.Font.GothamBlack
RoomCodeLabel.TextSize = 15
RoomCodeLabel.Parent = CoopModal

local BtnCreateRoom = makeButton(CoopModal, "👑 CRIAR SALA PRIVADA", Color3.fromRGB(6, 78, 59), C_NEON_GREEN, UDim2.fromOffset(218, 34))
BtnCreateRoom.Position = UDim2.fromOffset(12, 92)

local JoinCodeInput = Instance.new("TextBox")
JoinCodeInput.Size = UDim2.fromOffset(130, 34)
JoinCodeInput.Position = UDim2.fromOffset(238, 92)
JoinCodeInput.PlaceholderText = "QZ-XXXXXX"
JoinCodeInput.Text = ""
JoinCodeInput.TextColor3 = C_TEXT_MAIN
JoinCodeInput.Font = Enum.Font.GothamBlack
JoinCodeInput.TextSize = 13
styleFrame(JoinCodeInput, C_BG_CARD, C_NEON_CYAN, 7)
JoinCodeInput.Parent = CoopModal

local BtnJoinRoom = makeButton(CoopModal, "⚡ ENTRAR", Color3.fromRGB(2, 132, 199), C_NEON_CYAN, UDim2.fromOffset(92, 34))
BtnJoinRoom.Position = UDim2.fromOffset(374, 92)

local CoopRosterLabel = Instance.new("TextLabel")
CoopRosterLabel.Size = UDim2.new(1, -24, 0, 110)
CoopRosterLabel.Position = UDim2.fromOffset(12, 136)
styleFrame(CoopRosterLabel, C_BG_CARD, nil, 8)
CoopRosterLabel.Text = "Crie uma sala privada ou digite o código de 6 caracteres do seu amigo para sincronizar o esquadrão."
CoopRosterLabel.TextColor3 = C_TEXT_MAIN
CoopRosterLabel.Font = Enum.Font.GothamBold
CoopRosterLabel.TextSize = 12
CoopRosterLabel.TextWrapped = true
CoopRosterLabel.Parent = CoopModal

local CurrentRoomCode: string? = nil
local CurrentDivisionMode = "sectors"
local BtnToggleDivision = makeButton(CoopModal, "🗺 DIVISÃO: SETORES DIVIDIDOS", C_BG_CARD, C_NEON_CYAN, UDim2.fromOffset(220, 36))
BtnToggleDivision.Position = UDim2.fromOffset(12, 256)

local BtnStartCoopMatch = makeButton(CoopModal, "🚀 INICIAR OPERAÇÃO CO-OP", Color3.fromRGB(6, 95, 70), C_NEON_GREEN, UDim2.fromOffset(226, 36))
BtnStartCoopMatch.Position = UDim2.fromOffset(240, 256)

BtnCreateRoom.MouseButton1Click:Connect(function()
	CoopRoomEvent:FireServer("CreateRoom")
end)

BtnJoinRoom.MouseButton1Click:Connect(function()
	if #JoinCodeInput.Text >= 4 then
		CoopRoomEvent:FireServer("JoinRoom", JoinCodeInput.Text)
	end
end)

BtnToggleDivision.MouseButton1Click:Connect(function()
	CurrentDivisionMode = if CurrentDivisionMode == "sectors" then "free" else "sectors"
	BtnToggleDivision.Text = if CurrentDivisionMode == "sectors" then "🗺 DIVISÃO: SETORES DIVIDIDOS" else "🗺 DIVISÃO: MAPA LIVRE"
	if CurrentRoomCode then
		CoopRoomEvent:FireServer("ConfigureRoom", {
			Code = CurrentRoomCode,
			Division = CurrentDivisionMode,
		})
	end
end)

BtnStartCoopMatch.MouseButton1Click:Connect(function()
	if CurrentRoomCode then
		CoopRoomEvent:FireServer("StartCoopMatch", CurrentRoomCode)
	else
		CombatActionEvent:FireServer("RestartMatch", { MapId = "metro", Difficulty = "normal" })
		CoopModal.Visible = false
	end
end)

CoopRoomEvent.OnClientEvent:Connect(function(eventType: string, roomOrMsg: any)
	if eventType == "RoomUpdated" and type(roomOrMsg) == "table" then
		CurrentRoomCode = roomOrMsg.Code
		RoomCodeLabel.Text = "CÓDIGO DA SALA: " .. tostring(roomOrMsg.Code)
		local names = {}
		for _, m in ipairs(roomOrMsg.Players or {}) do
			table.insert(names, string.format("• P%d: %s (PRONTO)", m.Slot, m.DisplayName))
		end
		CoopRosterLabel.Text = string.format(
			"Esquadrão Conectado (%d/%d) · Mapa: %s · Modo: %s\n%s",
			#(roomOrMsg.Players or {}),
			roomOrMsg.MaxPlayers or 4,
			tostring(roomOrMsg.MapId),
			if roomOrMsg.Division == "free" then "Mapa Livre" else "Setores Divididos",
			table.concat(names, "\n")
		)
	elseif eventType == "RoomError" then
		_G.QuarentenaZ_ShowToast(tostring(roomOrMsg), "bad")
	elseif eventType == "CoopMatchStarted" then
		CoopModal.Visible = false
		_G.QuarentenaZ_ShowToast("🚀 Operação Co-op iniciada!", "good")
	end
end)

BtnCoopModal.MouseButton1Click:Connect(function()
	CoopModal.Visible = not CoopModal.Visible
end)

-- ============================================================================
-- 7. MODAL DE COMANDANTES (NV. 1–15), DOUTRINA TÁTICA E BESTIÁRIO
-- ============================================================================
local MetaModal = Instance.new("Frame")
MetaModal.Size = UDim2.fromOffset(560, 380)
MetaModal.Position = UDim2.new(0.5, -280, 0.5, -190)
styleFrame(MetaModal, C_BG_DARK, Color3.fromRGB(168, 85, 247), 12)
MetaModal.Visible = false
MetaModal.Parent = ScreenGui

local MetaTitle = Instance.new("TextLabel")
MetaTitle.Size = UDim2.new(1, -44, 0, 28)
MetaTitle.Position = UDim2.fromOffset(12, 10)
MetaTitle.BackgroundTransparency = 1
MetaTitle.Text = "🎖 COMANDANTES (NV. 1–15) & DOUTRINA TÁTICA"
MetaTitle.TextColor3 = Color3.fromRGB(192, 132, 252)
MetaTitle.Font = Enum.Font.GothamBlack
MetaTitle.TextSize = 14
MetaTitle.TextXAlignment = Enum.TextXAlignment.Left
MetaModal.Parent = ScreenGui
MetaTitle.Parent = MetaModal

local BtnCloseMeta = makeButton(MetaModal, "✕", C_BG_CARD, C_NEON_RED, UDim2.fromOffset(28, 26))
BtnCloseMeta.Position = UDim2.new(1, -36, 0, 10)
BtnCloseMeta.MouseButton1Click:Connect(function()
	MetaModal.Visible = false
end)

local MetaScroll = Instance.new("ScrollingFrame")
MetaScroll.Size = UDim2.new(1, -24, 1, -54)
MetaScroll.Position = UDim2.fromOffset(12, 44)
MetaScroll.BackgroundTransparency = 1
MetaScroll.ScrollBarThickness = 5
MetaScroll.CanvasSize = UDim2.new(0, 0, 0, 0)
MetaScroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
MetaScroll.Parent = MetaModal

local MetaListLayout = Instance.new("UIListLayout")
MetaListLayout.Padding = UDim.new(0, 8)
MetaListLayout.Parent = MetaScroll

local function refreshMetaModal()
	for _, ch in ipairs(MetaScroll:GetChildren()) do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end

	MetaTitle.Text = string.format(
		"🎖 COMANDANTES & LABORATÓRIO ALFA (🔬 %d BIOCÉLULAS)",
		LatestProfile.BioCells or 0
	)

	-- Seção 1: Os 3 Comandantes Jogáveis (Nível 1 ao 15)
	for _, cmdId in ipairs({ "vance", "helena", "kael" }) do
		local cDef = GameConfig.Commanders[cmdId]
		local xp = (LatestProfile.CommanderXp and LatestProfile.CommanderXp[cmdId]) or 0
		local lvInfo = GameConfig.GetCommanderLevelInfo(xp)
		local isSelected = (LatestProfile.ActiveCommander == cmdId)

		local card = Instance.new("Frame")
		card.Size = UDim2.new(1, -8, 0, 68)
		styleFrame(card, C_BG_CARD, if isSelected then C_NEON_GREEN else cDef.Color, 8)
		card.Parent = MetaScroll

		local lbl = Instance.new("TextLabel")
		lbl.Size = UDim2.new(1, -135, 1, -8)
		lbl.Position = UDim2.fromOffset(10, 4)
		lbl.BackgroundTransparency = 1
		lbl.TextXAlignment = Enum.TextXAlignment.Left
		lbl.TextWrapped = true
		lbl.Font = Enum.Font.GothamBold
		lbl.TextSize = 12
		lbl.TextColor3 = C_TEXT_MAIN
		lbl.Text = string.format("%s (%s) · Nível %d/15\n%s", cDef.Name, cDef.Title, lvInfo.Level, cDef.Description)
		lbl.Parent = card

		local pickBtn = makeButton(
			card,
			if isSelected then "✓ EM COMANDO" else "SELECIONAR",
			if isSelected then Color3.fromRGB(6, 78, 59) else C_BG_DARK,
			C_NEON_GREEN,
			UDim2.fromOffset(115, 34)
		)
		pickBtn.Position = UDim2.new(1, -124, 0.5, -17)
		pickBtn.TextSize = 11
		pickBtn.MouseButton1Click:Connect(function()
			MetaActionEvent:FireServer("SelectCommander", cmdId)
		end)
	end

	-- Seção 2: Doutrina Tática (Árvore de Talentos Permanentes)
	for perkKey, pDef in pairs(GameConfig.DoctrinePerks) do
		local curLv = (LatestProfile.DoctrinePerks and LatestProfile.DoctrinePerks[perkKey]) or 0
		local nextCost = pDef.Costs[curLv + 1]

		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, -8, 0, 52)
		styleFrame(row, C_BG_CARD, C_NEON_CYAN, 8)
		row.Parent = MetaScroll

		local lbl = Instance.new("TextLabel")
		lbl.Size = UDim2.new(1, -135, 1, -8)
		lbl.Position = UDim2.fromOffset(10, 4)
		lbl.BackgroundTransparency = 1
		lbl.TextXAlignment = Enum.TextXAlignment.Left
		lbl.Font = Enum.Font.GothamBold
		lbl.TextSize = 12
		lbl.TextColor3 = C_TEXT_MAIN
		lbl.Text = string.format("🔬 %s (Nível %d/%d)\n%s", pDef.Name, curLv, pDef.MaxLevel, pDef.Desc)
		lbl.Parent = row

		if nextCost then
			local buyBtn = makeButton(row, "PESQUISAR (" .. tostring(nextCost) .. "🔬)", Color3.fromRGB(2, 132, 199), C_NEON_CYAN, UDim2.fromOffset(118, 34))
			buyBtn.Position = UDim2.new(1, -126, 0.5, -17)
			buyBtn.TextSize = 11
			buyBtn.MouseButton1Click:Connect(function()
				MetaActionEvent:FireServer("BuyDoctrinePerk", perkKey)
			end)
		end
	end
end

BtnMetaModal.MouseButton1Click:Connect(function()
	MetaModal.Visible = not MetaModal.Visible
	if MetaModal.Visible then
		refreshMetaModal()
	end
end)

-- ============================================================================
-- 8. MODAL DO PLACAR TOP GLOBAL EM TEMPO REAL (ORDEREDDATASTORE + AVATAR ROBLOX)
-- ============================================================================
local RankModal = Instance.new("Frame")
RankModal.Size = UDim2.fromOffset(540, 370)
RankModal.Position = UDim2.new(0.5, -270, 0.5, -185)
styleFrame(RankModal, C_BG_DARK, C_NEON_GOLD, 12)
RankModal.Visible = false
RankModal.Parent = ScreenGui

local RankTitle = Instance.new("TextLabel")
RankTitle.Size = UDim2.new(1, -44, 0, 28)
RankTitle.Position = UDim2.fromOffset(12, 10)
RankTitle.BackgroundTransparency = 1
RankTitle.Text = "👑 RANKING TOP GLOBAL (ORDEREDDATASTORE EM TEMPO REAL)"
RankTitle.TextColor3 = C_NEON_GOLD
RankTitle.Font = Enum.Font.GothamBlack
RankTitle.TextSize = 14
RankTitle.TextXAlignment = Enum.TextXAlignment.Left
RankTitle.Parent = RankModal

local BtnCloseRank = makeButton(RankModal, "✕", C_BG_CARD, C_NEON_RED, UDim2.fromOffset(28, 26))
BtnCloseRank.Position = UDim2.new(1, -36, 0, 10)
BtnCloseRank.MouseButton1Click:Connect(function()
	RankModal.Visible = false
end)

local FilterBar = Instance.new("Frame")
FilterBar.Size = UDim2.new(1, -24, 0, 30)
FilterBar.Position = UDim2.fromOffset(12, 42)
FilterBar.BackgroundTransparency = 1
FilterBar.Parent = RankModal

local FilterLayout = Instance.new("UIListLayout")
FilterLayout.FillDirection = Enum.FillDirection.Horizontal
FilterLayout.Padding = UDim.new(0, 6)
FilterLayout.Parent = FilterBar

local RankScroll = Instance.new("ScrollingFrame")
RankScroll.Size = UDim2.new(1, -24, 1, -86)
RankScroll.Position = UDim2.fromOffset(12, 78)
RankScroll.BackgroundTransparency = 1
RankScroll.ScrollBarThickness = 5
RankScroll.CanvasSize = UDim2.new(0, 0, 0, 0)
RankScroll.AutomaticCanvasSize = Enum.AutomaticSize.Y
RankScroll.Parent = RankModal

local RankListLayout = Instance.new("UIListLayout")
RankListLayout.Padding = UDim.new(0, 5)
RankListLayout.Parent = RankScroll

local activeRankMode = "all"
local activeRankDiff = "all"

local function loadAndRenderLeaderboard()
	for _, ch in ipairs(RankScroll:GetChildren()) do
		if ch:IsA("Frame") then
			ch:Destroy()
		end
	end

	local ok, data = pcall(function()
		return GetLeaderboardFunc:InvokeServer(activeRankMode, activeRankDiff)
	end)
	if not ok or type(data) ~= "table" then
		return
	end

	for _, entry in ipairs(data.Entries or {}) do
		local isMe = (entry.UserId == LocalPlayer.UserId)
		local row = Instance.new("Frame")
		row.Size = UDim2.new(1, -8, 0, 44)
		styleFrame(row, if isMe then Color3.fromRGB(6, 78, 59) else C_BG_CARD, if isMe then C_NEON_GREEN else nil, 7)
		row.Parent = RankScroll

		-- Avatar Nativo do Jogador no Roblox
		local avImg = Instance.new("ImageLabel")
		avImg.Size = UDim2.fromOffset(34, 34)
		avImg.Position = UDim2.fromOffset(6, 5)
		avImg.BackgroundTransparency = 1
		styleFrame(avImg, C_BG_DARK, C_NEON_CYAN, 17)
		avImg.Parent = row

		task.spawn(function()
			local okThumb, content = pcall(function()
				return Players:GetUserThumbnailAsync(entry.UserId, Enum.ThumbnailType.HeadShot, Enum.ThumbnailSize.Size48x48)
			end)
			if okThumb and content then
				avImg.Image = content
			end
		end)

		local lbl = Instance.new("TextLabel")
		lbl.Size = UDim2.new(1, -54, 1, 0)
		lbl.Position = UDim2.fromOffset(48, 0)
		lbl.BackgroundTransparency = 1
		lbl.TextXAlignment = Enum.TextXAlignment.Left
		lbl.Font = Enum.Font.GothamBold
		lbl.TextSize = 12
		lbl.TextColor3 = C_TEXT_MAIN
		lbl.Text = string.format(
			"#%d · %s %s — 🌊 Onda %d · ☠ %d Abates · [%s / %s]",
			entry.Rank,
			tostring(entry.DisplayName),
			if isMe then "(VOCÊ)" else "",
			entry.Wave or 0,
			entry.Kills or 0,
			string.upper(tostring(entry.Mode or "solo")),
			string.upper(tostring(entry.Difficulty or "normal"))
		)
		lbl.Parent = row
	end
end

for _, fOpt in ipairs({
	{ Text = "🌐 Geral", Mode = "all", Diff = "all" },
	{ Text = "🎖 Solo", Mode = "solo", Diff = "all" },
	{ Text = "🤝 Co-op", Mode = "coop", Diff = "all" },
	{ Text = "☣ Apocalipse", Mode = "all", Diff = "apocalypse" },
}) do
	local fb = makeButton(FilterBar, fOpt.Text, C_BG_CARD, C_NEON_GOLD, UDim2.fromOffset(115, 28))
	fb.TextSize = 11
	fb.MouseButton1Click:Connect(function()
		activeRankMode = fOpt.Mode
		activeRankDiff = fOpt.Diff
		loadAndRenderLeaderboard()
	end)
end

BtnRankModal.MouseButton1Click:Connect(function()
	RankModal.Visible = not RankModal.Visible
	if RankModal.Visible then
		loadAndRenderLeaderboard()
	end
end)

-- ============================================================================
-- 9. RECEBIMENTO DE SNAPSHOTS DO SERVIDOR
-- ============================================================================
StateSyncEvent.OnClientEvent:Connect(function(snapshot: { [string]: any })
	LatestMatchSnapshot = snapshot
	LifePill.Text = string.format("❤️ %d", snapshot.BaseLife or 0)
	WavePill.Text = string.format("🌊 %d / 40", snapshot.Wave or 0)
	ZombiesPill.Text = string.format("🧟 %d", snapshot.RemainingZombies or 0)
	BtnSpeed.Text = string.format("⚡ %dx", snapshot.GameSpeed or 1)

	local myCoins = 650
	for _, p in ipairs(snapshot.Players or {}) do
		if p.UserId == LocalPlayer.UserId then
			myCoins = p.Coins
			break
		end
	end
	CoinsPill.Text = string.format("💰 $%d", myCoins)
	BtnStartWave.Text = if snapshot.WaveActive
		then ("🌊 ONDA " .. tostring(snapshot.Wave))
		else ("▶ ONDA " .. tostring((snapshot.Wave or 0) + 1))

	refreshCoopAllyDonationRows()
	if SelectedTowerId then
		refreshInspectorPanel()
	end
end)

ProfileSyncEvent.OnClientEvent:Connect(function(profile: { [string]: any })
	LatestProfile = profile
	if MetaModal.Visible then
		refreshMetaModal()
	end
end)
