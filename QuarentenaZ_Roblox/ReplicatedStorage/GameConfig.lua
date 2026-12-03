--!strict
-- ============================================================================
-- QUARENTENA Z (ROBLOX 3D EDITION) — CONFIGURAÇÃO COMPARTILHADA & DADOS TÁTICOS
-- Local no Roblox Studio: ReplicatedStorage > GameConfig (ModuleScript)
-- Contém:
--  • 22 Torres Completas (Combate + Suporte + Especiais BTD6) e 3 Linhas de Upgrade
--  • 21 Classes de Infectados (incluindo Boss Mutante de Alta Velocidade)
--  • 40 Ondas Fortalecidas + Escalamento Infinito (pós-Onda 40)
--  • Balanceamento (Nerf na Torre de Gelo e Ascendidas, Economia Tática)
--  • 3 Comandantes Jogáveis (Vance, Dra. Helena, Kael — Nível 1 ao 15)
--  • Doutrina Tática (Árvore de Talentos Permanentes) & Eventos Climáticos
--  • Mapas 3D Procedurais (Metrô Subterrâneo, Cidade Abandonada, Floresta, etc.)
-- ============================================================================

local GameConfig = {}

-- ============================================================================
-- 1. PARÂMETROS GERAIS DA PARTIDA E ECONOMIA RESTRITA
-- ============================================================================
GameConfig.Match = {
	BaseLife = 100,
	StartMoney = 650,
	VictoryWave = 40,
	SellRefundRatio = 0.70,
	ParagonRequiredTowers = 3,
	ParagonDamageMultiplier = 2.65, -- Balanceado (nerfado de 4.0x para 2.65x para preservar desafio)
	ParagonRateMultiplier = 1.45,
	MaxTowersPerPlayer = 28,
	CoopMaxPlayers = 4,
	SafeRoomAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ", -- Sem 0, O, 1, I
	Priorities = { "First", "Last", "Strong", "Close" },
	PriorityLabels = {
		First = "Primeiro",
		Last = "Último",
		Strong = "Mais Forte",
		Close = "Mais Perto",
	},
}

GameConfig.Difficulties = {
	easy = { Name = "Fácil", HpMult = 0.85, SpeedMult = 0.94, RewardMult = 1.12, StartMoney = 750 },
	normal = { Name = "Normal", HpMult = 1.00, SpeedMult = 1.00, RewardMult = 1.00, StartMoney = 650 },
	hard = { Name = "Difícil", HpMult = 1.28, SpeedMult = 1.07, RewardMult = 0.90, StartMoney = 580 },
	apocalypse = { Name = "Apocalipse", HpMult = 1.65, SpeedMult = 1.14, RewardMult = 0.82, StartMoney = 520 },
}

-- ============================================================================
-- 2. OS 3 COMANDANTES JOGÁVEIS (NÍVEL 1 AO 15)
-- ============================================================================
GameConfig.Commanders = {
	vance = {
		Id = "vance",
		Name = "Comandante Vance",
		Title = "Bastião Blindado",
		Color = Color3.fromRGB(56, 189, 248),
		Role = "Artilharia Balística & Defesa de Perímetro",
		Description = "Amplifica o dano de torres balísticas/explosivas e reforça a blindagem máxima da Base Alfa.",
	},
	helena = {
		Id = "helena",
		Name = "Dra. Helena Kovács",
		Title = "Valquíria Bio-Tech",
		Color = Color3.fromRGB(168, 85, 247),
		Role = "Energia, Elementos & Recarga Tática",
		Description = "Aumenta o dano elemental/laser/químico e reduz o tempo de recarga das habilidades ativas.",
	},
	kael = {
		Id = "kael",
		Name = "Major Kael Sterling",
		Title = "Fantasma Tático",
		Color = Color3.fromRGB(16, 185, 129),
		Role = "Operações Especiais, Alcance & Economia",
		Description = "Expande o alcance de radar das torres, concede moedas iniciais extras e fortalece Sniper, Dino e Direcional.",
	},
}

function GameConfig.GetCommanderLevelInfo(xp: number)
	local safeXp = math.max(0, math.floor(tonumber(xp) or 0))
	local level = 1
	local accum = 0
	local needed = 120
	for lv = 1, 14 do
		local step = math.floor(120 * (1.25 ^ (lv - 1)))
		if safeXp >= accum + step then
			accum += step
			level = lv + 1
		else
			needed = step
			break
		end
	end
	local currentInLevel = if level >= 15 then needed else math.max(0, safeXp - accum)
	return {
		Level = math.clamp(level, 1, 15),
		MaxLevel = 15,
		Xp = safeXp,
		CurrentInLevel = currentInLevel,
		NeededForNext = needed,
		Progress = if level >= 15 then 1 else math.clamp(currentInLevel / math.max(1, needed), 0, 1),
	}
end

function GameConfig.GetCommanderBonuses(commanderId: string, levelOrXp: number)
	local id = if GameConfig.Commanders[commanderId] then commanderId else "vance"
	local lv = if levelOrXp >= 1 and levelOrXp <= 15 and math.floor(levelOrXp) == levelOrXp
		then levelOrXp
		else GameConfig.GetCommanderLevelInfo(levelOrXp).Level

	return {
		CommanderId = id,
		Level = lv,
		BallisticDamageMult = if id == "vance" then 1 + (0.03 + lv * 0.015) else 1.0,
		BaseLifeBonus = if id == "vance" then lv * 3 else 0,
		ElementalDamageMult = if id == "helena" then 1 + (0.04 + lv * 0.017) else 1.0,
		AbilityCooldownMult = if id == "helena" then math.max(0.70, 1 - (0.03 + lv * 0.013)) else 1.0,
		GlobalRangeMult = if id == "kael" then 1 + (0.02 + lv * 0.012) else 1.0,
		StartMoneyBonus = if id == "kael" then (15 + lv * 10) else 0,
		SpecOpsDamageMult = if id == "kael" then 1 + (0.04 + lv * 0.016) else 1.0,
	}
end

-- ============================================================================
-- 3. DOUTRINA TÁTICA (ÁRVORE DE TALENTOS PERMANENTES — LABORATÓRIO ALFA)
-- ============================================================================
GameConfig.DoctrinePerks = {
	initial_coins = { Name = "Suprimentos Iniciais", MaxLevel = 5, Costs = { 1, 2, 3, 4, 5 }, BonusPerLevel = 45, Desc = "+$45 moedas iniciais por nível." },
	sell_refund = { Name = "Logística de Desmonte", MaxLevel = 5, Costs = { 1, 2, 3, 4, 5 }, BonusPerLevel = 0.03, Desc = "+3% reembolso ao vender torres por nível." },
	crit_chance = { Name = "Munição Perfurante", MaxLevel = 5, Costs = { 2, 3, 4, 5, 6 }, BonusPerLevel = 0.02, Desc = "+2% chance de acerto crítico (2x dano) por nível." },
	tower_range = { Name = "Radares Amplificados", MaxLevel = 5, Costs = { 2, 3, 4, 5, 6 }, BonusPerLevel = 0.03, Desc = "+3% alcance para todas as torres por nível." },
	base_armor = { Name = "Bunker Fortificado", MaxLevel = 5, Costs = { 1, 2, 3, 4, 5 }, BonusPerLevel = 6, Desc = "+6 vida máxima da Base Alfa por nível." },
	elemental_combo = { Name = "Sinergia Elemental", MaxLevel = 5, Costs = { 2, 3, 4, 5, 6 }, BonusPerLevel = 0.06, Desc = "+6% dano em torres de fogo, gelo, choque e ácido." },
}

-- ============================================================================
-- 4. EVENTOS CLIMÁTICOS E ALERTAS DE HORDA
-- ============================================================================
GameConfig.WeatherEvents = {
	toxic_fog = {
		Id = "toxic_fog",
		Name = "NÉVOA BIOLÓGICA TÓXICA",
		Description = "Visibilidade reduzida: Torres sem radar perdem 10% de alcance, mas Snipers e Radares ganham +25% de crítico!",
		AmbientColor = Color3.fromRGB(36, 72, 42),
		FogEnd = 220,
	},
	emp_storm = {
		Id = "emp_storm",
		Name = "TEMPESTADE ELETROMAGNÉTICA",
		Description = "Sobrecarga ionizante: Torres de Tesla, Canhão Elétrico e Usina de Minas causam +35% de dano!",
		AmbientColor = Color3.fromRGB(28, 52, 92),
		FogEnd = 280,
	},
	mutant_ambush = {
		Id = "mutant_ambush",
		Name = "EMBOSCADA MUTANTE DETECTADA",
		Description = "Horda frenética: Infectados avançam +12% mais rápido, mas concedem +20% de moedas por abate!",
		AmbientColor = Color3.fromRGB(82, 24, 28),
		FogEnd = 250,
	},
}

-- ============================================================================
-- 5. AS 22 TORRES TÁTICAS (COM 3 LINHAS DE UPGRADE E PROPRIEDADES 3D)
-- ============================================================================
-- Nota: LineOfSightBlocked = true para torres de tiro direto que não podem
-- atravessar barreiras físicas (pilares/vagões/muros) sem upgrade de Tier 4+.
GameConfig.TowerOrder = {
	"gunner", "dartgun", "dino", "minefactory", "sniper", "mortar",
	"flame", "tesla", "ice", "poison", "antitank", "archer",
	"boomerang", "engineer", "radar", "shotgun", "drone", "demolition",
	"railgun", "medstation", "portal", "supplydepot",
}

GameConfig.Towers = {
	gunner = {
		Name = "Atirador Automático",
		Role = "combat",
		Cost = 160,
		Damage = 12,
		Rate = 3.2,
		Range = 28,
		Pierce = 1,
		DamageType = "Physical",
		DetectCamo = false,
		CanAir = true,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(56, 189, 248),
		SecondaryColor = Color3.fromRGB(30, 41, 59),
		Shape = "TurretDual",
		Desc = "Sentinela de disparo rápido e baixo custo para contenção inicial.",
	},
	dartgun = {
		Name = "Metralhadora Direcional",
		Role = "combat",
		Cost = 360,
		Damage = 16,
		Rate = 5.4,
		Range = 65,
		Pierce = 2,
		DamageType = "Physical",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = true,
		DirectionalAim = true,
		PrimaryColor = Color3.fromRGB(14, 165, 233),
		SecondaryColor = Color3.fromRGB(15, 23, 42),
		Shape = "DirectionalLaser",
		Desc = "Dispara feixe laser/projéteis contínuos travados no ponto do mapa escolhido pelo jogador.",
	},
	dino = {
		Name = "Domador Jurássico",
		Role = "combat",
		Cost = 540,
		Damage = 58,
		Rate = 1.15,
		Range = 32,
		Pierce = 4,
		DamageType = "Physical",
		DetectCamo = true,
		CanAir = false,
		LineOfSightBlocked = false,
		HasCyberDino = true,
		Ability = { Name = "Rugido Sísmico", Cost = 175, Cooldown = 28, Desc = "O Dinossauro Cibernético emite uma onda de choque que atordoa e devora infectados próximos." },
		PrimaryColor = Color3.fromRGB(34, 197, 94),
		SecondaryColor = Color3.fromRGB(20, 83, 45),
		Shape = "DinoHandler",
		Desc = "Invoca um Dinossauro Cibernético 3D animado que patrulha os trilhos mordendo a horda.",
	},
	minefactory = {
		Name = "Usina de Minas Terrestres",
		Role = "combat",
		Cost = 450,
		Damage = 85,
		Rate = 0.72,
		Range = 30,
		Pierce = 5,
		StunDuration = 0.85,
		MaxMines = 16,
		DamageType = "Explosive",
		DetectCamo = true,
		CanAir = false,
		LineOfSightBlocked = false,
		SpawnsTrackMines = true,
		PrimaryColor = Color3.fromRGB(250, 204, 21),
		SecondaryColor = Color3.fromRGB(51, 65, 85),
		Shape = "MineFactory",
		Desc = "Ejeta minas 3D acumuláveis na pista que detonam com arcos elétricos e atordoamento (stun).",
	},
	sniper = {
		Name = "Sniper de Elite",
		Role = "combat",
		Cost = 340,
		Damage = 95,
		Rate = 0.68,
		Range = 160, -- Alcance global na arena, mas bloqueado por barreiras 3D (Workspace:Raycast)
		Pierce = 1,
		ArmorPen = 0.25,
		CritChance = 0.10,
		CritMult = 2.6,
		DamageType = "Physical",
		DetectCamo = false,
		CanAir = true,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(244, 63, 94),
		SecondaryColor = Color3.fromRGB(30, 41, 59),
		Shape = "SniperTower",
		Desc = "Alcance global de alta precisão. Bloqueado por pilares e vagões até adquirir Mira Térmica/Satélite.",
	},
	mortar = {
		Name = "Morteiro Pesado",
		Role = "combat",
		Cost = 480,
		Damage = 110,
		Rate = 0.55,
		Range = 85,
		SplashRadius = 14,
		Pierce = 8,
		DamageType = "Explosive",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = false, -- Tiro parabólico por cima das barreiras
		Ability = { Name = "Barragem Explosiva", Cost = 210, Cooldown = 28, Desc = "Bombardeia todos os infectados na pista com artilharia pesada." },
		PrimaryColor = Color3.fromRGB(249, 115, 22),
		SecondaryColor = Color3.fromRGB(39, 39, 42),
		Shape = "ArtilleryMortar",
		Desc = "Artilharia parabólica em área que ignora barreiras físicas.",
	},
	flame = {
		Name = "Lança-Chamas",
		Role = "combat",
		Cost = 290,
		Damage = 14,
		BurnDps = 22,
		BurnDuration = 3.5,
		Rate = 4.2,
		Range = 22,
		Pierce = 4,
		DamageType = "Fire",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = true,
		Ability = { Name = "Jato de Napalm", Cost = 155, Cooldown = 26, Desc = "Incendeia todos os inimigos no alcance com chama intensa." },
		PrimaryColor = Color3.fromRGB(239, 68, 68),
		SecondaryColor = Color3.fromRGB(69, 10, 10),
		Shape = "FlameTurret",
		Desc = "Incinera grupos de infectados a curta distância com dano contínuo.",
	},
	tesla = {
		Name = "Bobina de Tesla",
		Role = "combat",
		Cost = 410,
		Damage = 42,
		ChainCount = 4,
		Rate = 1.25,
		Range = 28,
		Pierce = 4,
		DamageType = "Electric",
		DetectCamo = false,
		CanAir = true,
		LineOfSightBlocked = false,
		Ability = { Name = "Sobrecarga Elétrica", Cost = 150, Cooldown = 25, Desc = "Dobra o dano e arcos elétricos da torre por 6 segundos." },
		PrimaryColor = Color3.fromRGB(56, 189, 248),
		SecondaryColor = Color3.fromRGB(12, 74, 110),
		Shape = "TeslaCoil",
		Desc = "Dispara raios em cadeia que saltam entre múltiplos infectados.",
	},
	ice = {
		Name = "Torre Criogênica",
		Role = "combat",
		Cost = 280,
		Damage = 10,
		SlowFactor = 0.28, -- Balanceado (nerfado de 0.55 para 0.28 base, máximo 0.48 em T5)
		SlowDuration = 2.0,
		FreezeChance = 0.08,
		FreezeDuration = 0.55,
		Rate = 0.95,
		Range = 23,
		Pierce = 6,
		DamageType = "Ice",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = false,
		PrimaryColor = Color3.fromRGB(125, 211, 252),
		SecondaryColor = Color3.fromRGB(15, 23, 42),
		Shape = "CryoEmitter",
		Desc = "Emite pulsos glaciais que desaceleram e congelam infectados no raio.",
	},
	poison = {
		Name = "Dispersor Bio-Químico",
		Role = "combat",
		Cost = 330,
		Damage = 18,
		PoisonDps = 26,
		PoisonDuration = 4.0,
		ArmorStrip = 0.15,
		Rate = 1.35,
		Range = 30,
		Pierce = 3,
		DamageType = "Poison",
		DetectCamo = false,
		CanAir = true,
		LineOfSightBlocked = false,
		PrimaryColor = Color3.fromRGB(132, 204, 22),
		SecondaryColor = Color3.fromRGB(26, 46, 5),
		Shape = "BioSprayer",
		Desc = "Envenena infectados e corrói blindagens pesadas ao longo do tempo.",
	},
	antitank = {
		Name = "Canhão Antitanque",
		Role = "combat",
		Cost = 520,
		Damage = 175,
		BigMult = 1.65,
		ArmorPen = 0.65,
		Rate = 0.48,
		Range = 46,
		Pierce = 2,
		DamageType = "Physical",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(245, 158, 11),
		SecondaryColor = Color3.fromRGB(39, 39, 42),
		Shape = "HeavyCannon",
		Desc = "Artilharia perfurante projetada para destruir Brutos, Gigantes e Chefes.",
	},
	archer = {
		Name = "Besta Balística",
		Role = "combat",
		Cost = 210,
		Damage = 26,
		CritChance = 0.15,
		CritMult = 2.2,
		Rate = 1.85,
		Range = 34,
		Pierce = 2,
		DamageType = "Physical",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(16, 185, 129),
		SecondaryColor = Color3.fromRGB(30, 41, 59),
		Shape = "Ballista",
		Desc = "Dispara virotes de alta precisão com detecção natural de camuflados.",
	},
	boomerang = {
		Name = "Lançador de Lâminas",
		Role = "combat",
		Cost = 270,
		Damage = 22,
		Rate = 1.45,
		Range = 29,
		Pierce = 5,
		DamageType = "Physical",
		DetectCamo = false,
		CanAir = true,
		LineOfSightBlocked = false,
		PrimaryColor = Color3.fromRGB(168, 85, 247),
		SecondaryColor = Color3.fromRGB(30, 27, 75),
		Shape = "BladeSpinner",
		Desc = "Lança discos rotativos que atravessam fileiras inteiras de zumbis.",
	},
	engineer = {
		Name = "Engenheiro de Combate",
		Role = "combat",
		Cost = 380,
		Damage = 30,
		ChainCount = 2,
		Rate = 1.75,
		Range = 31,
		Pierce = 2,
		DamageType = "Electric",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(251, 191, 36),
		SecondaryColor = Color3.fromRGB(30, 41, 59),
		Shape = "TechTurret",
		Desc = "Torre híbrida de plasma que detecta camuflados e sobrecarrega alvos.",
	},
	radar = {
		Name = "Radar Sentinela",
		Role = "support",
		Cost = 310,
		Damage = 15,
		Rate = 1.2,
		Range = 36,
		Pierce = 1,
		AuraRange = 0.18,
		AuraCamo = true,
		DamageType = "Electric",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = false,
		PrimaryColor = Color3.fromRGB(52, 211, 153),
		SecondaryColor = Color3.fromRGB(6, 78, 59),
		Shape = "RadarDish",
		Desc = "Revela zumbis camuflados/voadores e concede +18% de alcance às torres próximas.",
	},
	shotgun = {
		Name = "Escopeta de Trincheira",
		Role = "combat",
		Cost = 250,
		Damage = 48,
		Rate = 1.05,
		Range = 21,
		Pierce = 4,
		DamageType = "Physical",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(248, 113, 113),
		SecondaryColor = Color3.fromRGB(30, 41, 59),
		Shape = "ShotgunBunker",
		Desc = "Disparo em cone devastador a curta distância com alto recuo.",
	},
	drone = {
		Name = "Hangar de Drones",
		Role = "combat",
		Cost = 440,
		Damage = 28,
		Rate = 2.6,
		Range = 45,
		Pierce = 2,
		DamageType = "Physical",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = false, -- Drones voam acima das barreiras
		Ability = { Name = "Enxame de Drones", Cost = 180, Cooldown = 30, Desc = "Lança ataque aéreo sincronizado contra os alvos mais fortes." },
		PrimaryColor = Color3.fromRGB(56, 189, 248),
		SecondaryColor = Color3.fromRGB(15, 23, 42),
		Shape = "DronePad",
		Desc = "Opera drones autônomos aéreos que ignoram obstáculos e caçam voadores.",
	},
	demolition = {
		Name = "Lançador de Granadas",
		Role = "combat",
		Cost = 420,
		Damage = 75,
		SplashRadius = 11,
		StunDuration = 0.35,
		Rate = 0.85,
		Range = 35,
		Pierce = 6,
		DamageType = "Explosive",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = false,
		PrimaryColor = Color3.fromRGB(251, 146, 60),
		SecondaryColor = Color3.fromRGB(39, 39, 42),
		Shape = "GrenadeLauncher",
		Desc = "Dispara granadas de fragmentação que atordoam aglomerados.",
	},
	railgun = {
		Name = "Canhão Eletromagnético",
		Role = "combat",
		Cost = 640,
		Damage = 240,
		ArmorPen = 0.85,
		BigMult = 1.8,
		Rate = 0.42,
		Range = 72,
		Pierce = 6,
		DamageType = "Electric",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = true,
		PrimaryColor = Color3.fromRGB(192, 132, 252),
		SecondaryColor = Color3.fromRGB(15, 23, 42),
		Shape = "Railgun",
		Desc = "Acelerador magnético linear que atravessa múltiplos blindados e chefes.",
	},
	medstation = {
		Name = "Estação Tática de Comando",
		Role = "support",
		Cost = 400,
		Damage = 0,
		Rate = 1.0,
		Range = 34,
		AuraDamage = 0.20,
		AuraRate = 0.18,
		DamageType = "Support",
		DetectCamo = true,
		CanAir = false,
		LineOfSightBlocked = false,
		Ability = { Name = "Ordem de Fogo Total", Cost = 180, Cooldown = 32, Desc = "Concede +35% cadência a todas as torres próximas por 7s e restaura +5 vida da base." },
		PrimaryColor = Color3.fromRGB(45, 212, 191),
		SecondaryColor = Color3.fromRGB(19, 78, 74),
		Shape = "CommandBeacon",
		Desc = "Buffa o dano e a velocidade de disparo de todas as torres aliadas no raio.",
	},
	portal = {
		Name = "Torre de Portal Tático",
		Role = "support",
		Cost = 580,
		Damage = 35,
		Rate = 1.1,
		Range = 36,
		Pierce = 3,
		WarpBackDistance = 42,
		DamageType = "Energy",
		DetectCamo = true,
		CanAir = true,
		LineOfSightBlocked = false,
		HasPortalExit = true,
		Ability = { Name = "Fenda Dimensional", Cost = 160, Cooldown = 24, Desc = "Abre um portal 3D no alcance e teletransporta até 10 zumbis/chefes de volta para a saída na pista." },
		PrimaryColor = Color3.fromRGB(192, 132, 252),
		SecondaryColor = Color3.fromRGB(59, 7, 100),
		Shape = "PortalGate",
		Desc = "Cria fendas dimensionais 3D que recuam hordas e chefes de volta ao início da pista.",
	},
	supplydepot = {
		Name = "Base de Suprimentos",
		Role = "support",
		Cost = 460,
		Damage = 0,
		IncomePerTick = 32,
		Rate = 0.22,
		Range = 20,
		DamageType = "Support",
		DetectCamo = false,
		CanAir = false,
		LineOfSightBlocked = false,
		Ability = { Name = "Entrega Aérea 3D", Cost = 120, Cooldown = 38, Desc = "Lança uma Caixa de Suprimento Aéreo 3D clicável no mapa com +$260 moedas." },
		PrimaryColor = Color3.fromRGB(250, 204, 21),
		SecondaryColor = Color3.fromRGB(66, 32, 6),
		Shape = "SupplyDepot",
		Desc = "Gera fluxo constante de moedas durante o combate para financiar defesas caras.",
	},
}

-- ============================================================================
-- 6. AS 3 LINHAS DE EVOLUÇÃO (5 TIERS POR LINHA + BYPASS DE LINHA DE VISÃO)
-- ============================================================================
-- Linha 1: Calibre Pesado (Foco em Dano, Perfuração de Armadura e Impacto contra Chefes)
-- Linha 2: Cadência & Tática (Foco em Velocidade de Disparo, Crítico e Habilidade)
-- Linha 3: Tecnologia & Óptica (Foco em Alcance, Detecção Camo e Visão Térmica/Satélite no Tier 4+)
GameConfig.UpgradePaths = {
	{
		PathIndex = 1,
		Name = "Calibre Pesado",
		Accent = Color3.fromRGB(249, 115, 22),
		Tiers = {
			{ Tier = 1, Name = "Munição Reforçada", CostMult = 0.55, DmgMult = 1.22, PierceAdd = 1, Desc = "+22% Dano e +1 Perfuração." },
			{ Tier = 2, Name = "Núcleo de Tungstênio", CostMult = 0.90, DmgMult = 1.28, ArmorPenAdd = 0.20, Desc = "+28% Dano e +20% Perfuração de Blindagem." },
			{ Tier = 3, Name = "Impacto Destruidor", CostMult = 1.55, DmgMult = 1.38, BigMultAdd = 0.35, Desc = "+38% Dano e +35% Dano extra contra Gigantes/Chefes." },
			{ Tier = 4, Name = "Artilharia de Cerco", CostMult = 2.60, DmgMult = 1.50, PierceAdd = 2, Desc = "+50% Dano e +2 Perfuração pesada." },
			{ Tier = 5, Name = "Devastador Ômega", CostMult = 4.40, DmgMult = 1.75, ArmorPenAdd = 0.45, BigMultAdd = 0.55, Desc = "Poder máximo: +75% Dano e destrói qualquer blindagem." },
		},
	},
	{
		PathIndex = 2,
		Name = "Cadência & Tática",
		Accent = Color3.fromRGB(56, 189, 248),
		Tiers = {
			{ Tier = 1, Name = "Gatilho Hidráulico", CostMult = 0.50, RateMult = 1.20, Desc = "+20% Velocidade de Disparo." },
			{ Tier = 2, Name = "Resfriamento Ativo", CostMult = 0.85, RateMult = 1.25, CritAdd = 0.08, Desc = "+25% Cadência e +8% Chance de Crítico." },
			{ Tier = 3, Name = "Rajada Sincronizada", CostMult = 1.45, RateMult = 1.32, DmgMult = 1.15, Desc = "+32% Cadência e +15% Dano." },
			{ Tier = 4, Name = "Reator Turbo", CostMult = 2.45, RateMult = 1.40, CritAdd = 0.14, Desc = "+40% Cadência e +14% Chance de Crítico." },
			{ Tier = 5, Name = "Tempestade Suprema", CostMult = 4.10, RateMult = 1.60, DmgMult = 1.30, Desc = "Velocidade extrema: +60% Cadência e +30% Dano." },
		},
	},
	{
		PathIndex = 3,
		Name = "Tecnologia & Óptica",
		Accent = Color3.fromRGB(168, 85, 247),
		Tiers = {
			{ Tier = 1, Name = "Lentes Táticas", CostMult = 0.45, RangeMult = 1.15, Desc = "+15% Alcance de Detecção." },
			{ Tier = 2, Name = "Sensor Infravermelho", CostMult = 0.80, RangeMult = 1.15, GrantCamo = true, Desc = "+15% Alcance e revela infectados Camuflados." },
			{ Tier = 3, Name = "Balística Inteligente", CostMult = 1.35, RangeMult = 1.20, DmgMult = 1.20, GrantAir = true, Desc = "+20% Alcance, +20% Dano e atinge Voadores." },
			{ Tier = 4, Name = "Mira Térmica Orbital", CostMult = 2.35, RangeMult = 1.25, DmgMult = 1.25, IgnoreLoS = true, Desc = "Contorna Barreiras Físicas (ignora bloqueio de visão) + 25% Dano." },
			{ Tier = 5, Name = "Satélite Omnisciente", CostMult = 3.90, RangeMult = 1.40, DmgMult = 1.45, CritAdd = 0.20, IgnoreLoS = true, Desc = "Visão Orbital Total: ignora barreiras, +40% Alcance e +45% Dano." },
		},
	},
}

-- ============================================================================
-- 7. AS 21 CLASSES DE INFECTADOS (INCLUINDO BOSS MUTANTE DE ALTA VELOCIDADE)
-- ============================================================================
GameConfig.Zombies = {
	common = { Name = "Infectado Comum", Hp = 55, Speed = 11, Reward = 11, Armor = 0.0, Leak = 1, Scale = 1.0, UnlockWave = 1, Color = Color3.fromRGB(108, 138, 100) },
	runner = { Name = "Corredor Frenético", Hp = 38, Speed = 19, Reward = 12, Armor = 0.0, Leak = 1, Scale = 0.92, UnlockWave = 2, Color = Color3.fromRGB(130, 154, 112) },
	armored = { Name = "Blindado Militar", Hp = 185, Speed = 8.5, Reward = 22, Armor = 0.45, Leak = 2, Scale = 1.15, UnlockWave = 4, Color = Color3.fromRGB(88, 108, 92) },
	camo = { Name = "Espreitador Camuflado", Hp = 95, Speed = 13, Reward = 18, Armor = 0.10, Leak = 2, Scale = 1.0, UnlockWave = 5, Camo = true, Color = Color3.fromRGB(70, 96, 76) },
	toxic = { Name = "Mutante Tóxico", Hp = 140, Speed = 10.5, Reward = 20, Armor = 0.12, Leak = 2, Scale = 1.08, UnlockWave = 6, Toxic = true, Color = Color3.fromRGB(127, 208, 96) },
	flyer = { Name = "Gárgula Voador", Hp = 105, Speed = 16, Reward = 21, Armor = 0.0, Leak = 2, Scale = 0.95, UnlockWave = 7, Flying = true, FlyHeight = 9, Color = Color3.fromRGB(122, 144, 152) },
	digger = { Name = "Escavador Subterrâneo", Hp = 165, Speed = 13.5, Reward = 22, Armor = 0.22, Leak = 3, Scale = 1.05, UnlockWave = 8, Digger = true, Color = Color3.fromRGB(128, 108, 80) },
	explosive = { Name = "Volátil Explosivo", Hp = 130, Speed = 13, Reward = 22, Armor = 0.05, Leak = 3, Scale = 1.1, UnlockWave = 8, Explosive = true, Color = Color3.fromRGB(184, 122, 82) },
	healer = { Name = "Xamã Bio-Curandeiro", Hp = 220, Speed = 9.5, Reward = 30, Armor = 0.15, Leak = 3, Scale = 1.12, UnlockWave = 9, Healer = true, Color = Color3.fromRGB(115, 184, 150) },
	parasite = { Name = "Hospedeiro Parasita", Hp = 155, Speed = 15, Reward = 24, Armor = 0.05, Leak = 2, Scale = 1.0, UnlockWave = 10, Parasite = true, Color = Color3.fromRGB(142, 168, 92) },
	brute = { Name = "Bruto Demolidor", Hp = 540, Speed = 7.5, Reward = 48, Armor = 0.35, Leak = 5, Scale = 1.38, UnlockWave = 10, Color = Color3.fromRGB(110, 122, 92) },
	splitter = { Name = "Divisor Celular", Hp = 260, Speed = 10.5, Reward = 32, Armor = 0.12, Leak = 3, Scale = 1.22, UnlockWave = 11, Splits = true, Color = Color3.fromRGB(134, 168, 106) },
	jumper = { Name = "Saltador Acrobata", Hp = 210, Speed = 16.5, Reward = 28, Armor = 0.08, Leak = 3, Scale = 1.08, UnlockWave = 12, Jumper = true, Color = Color3.fromRGB(122, 158, 114) },
	giant = { Name = "Gigante Aberrante", Hp = 1250, Speed = 6.2, Reward = 85, Armor = 0.35, Leak = 8, Scale = 1.65, UnlockWave = 12, Big = true, Color = Color3.fromRGB(98, 120, 88) },
	screamer = { Name = "Gritador Sônico", Hp = 240, Speed = 11.5, Reward = 34, Armor = 0.10, Leak = 3, Scale = 1.08, UnlockWave = 13, Screamer = true, Color = Color3.fromRGB(154, 128, 156) },
	regen = { Name = "Regenerador Alfa", Hp = 460, Speed = 9.5, Reward = 42, Armor = 0.20, Leak = 4, Scale = 1.24, UnlockWave = 14, RegenPerSec = 24, Color = Color3.fromRGB(94, 168, 118) },
	shielded = { Name = "Guardião com Escudo", Hp = 480, Speed = 8.2, Reward = 36, Armor = 0.72, Leak = 5, Scale = 1.25, UnlockWave = 15, Shield = true, Color = Color3.fromRGB(117, 131, 91) },
	speedboss = {
		Name = "Carnífice Voraz (Boss Veloz)",
		Hp = 3200,
		Speed = 21.5, -- Alta velocidade! Exige minas com stun, gelo e foco tático
		Reward = 340,
		Armor = 0.30,
		Leak = 18,
		Scale = 1.75,
		UnlockWave = 15,
		Boss = true,
		Big = true,
		SpeedBoss = true,
		Color = Color3.fromRGB(239, 68, 68),
	},
	commander = { Name = "Comandante Infectado", Hp = 620, Speed = 7.8, Reward = 58, Armor = 0.30, Leak = 7, Scale = 1.42, UnlockWave = 18, BuffAura = true, Color = Color3.fromRGB(177, 166, 108) },
	colossus = {
		Name = "Colosso Blindado (Boss)",
		Hp = 6800,
		Speed = 5.4,
		Reward = 480,
		Armor = 0.48,
		Leak = 25,
		Scale = 2.15,
		UnlockWave = 25,
		Boss = true,
		Big = true,
		Color = Color3.fromRGB(126, 95, 88),
	},
	nemesis = {
		Name = "Nêmesis Apocalíptico (Boss Final)",
		Hp = 19500,
		Speed = 5.0,
		Reward = 1400,
		Armor = 0.55,
		Leak = 50,
		Scale = 2.55,
		UnlockWave = 40,
		Boss = true,
		Big = true,
		RegenPerSec = 45,
		Color = Color3.fromRGB(154, 58, 74),
	},
}

-- ============================================================================
-- 8. GERADOR DE 40 ONDAS FORTALECIDAS + MODO INFINITO (PÓS-ONDA 40)
-- ============================================================================
function GameConfig.BuildWaveQueue(waveNum: number, diffKey: string, playerCount: number)
	local diff = GameConfig.Difficulties[diffKey] or GameConfig.Difficulties.normal
	local coopScale = 1 + math.max(0, (playerCount or 1) - 1) * 0.32
	local infiniteMult = if waveNum > 40 then (1.16 ^ (waveNum - 40)) else 1.0
	local hpMult = diff.HpMult * coopScale * (1 + (waveNum - 1) * 0.14) * infiniteMult

	local queue = {}
	local function pushGroup(zKey: string, count: number, delay: number)
		for _ = 1, count do
			table.insert(queue, {
				Key = zKey,
				HpMult = hpMult,
				SpeedMult = diff.SpeedMult * (if waveNum > 40 then 1.08 else 1.0),
				RewardMult = diff.RewardMult,
				SpawnDelay = delay,
			})
		end
	end

	-- Composição progressiva de ondas (1 a 40 + Infinito)
	local baseCount = math.min(48, 6 + math.floor(waveNum * 1.4))
	pushGroup("common", math.max(4, math.floor(baseCount * 0.45)), 0.70)

	if waveNum >= 2 then
		pushGroup("runner", math.floor(3 + waveNum * 0.6), 0.48)
	end
	if waveNum >= 4 then
		pushGroup("armored", math.floor(2 + waveNum * 0.45), 0.95)
	end
	if waveNum >= 5 then
		pushGroup("camo", math.floor(2 + waveNum * 0.4), 0.80)
	end
	if waveNum >= 6 then
		pushGroup("toxic", math.floor(2 + waveNum * 0.35), 0.85)
	end
	if waveNum >= 7 then
		pushGroup("flyer", math.floor(2 + waveNum * 0.38), 0.72)
	end
	if waveNum >= 8 then
		pushGroup("digger", math.floor(1 + waveNum * 0.3), 0.90)
		pushGroup("explosive", math.floor(1 + waveNum * 0.3), 0.85)
	end
	if waveNum >= 9 then
		pushGroup("healer", math.floor(1 + waveNum * 0.22), 1.30)
	end
	if waveNum >= 10 then
		pushGroup("brute", math.floor(1 + waveNum * 0.25), 1.60)
		pushGroup("parasite", math.floor(2 + waveNum * 0.28), 0.75)
	end
	if waveNum >= 11 then
		pushGroup("splitter", math.floor(1 + waveNum * 0.25), 1.10)
	end
	if waveNum >= 12 then
		pushGroup("jumper", math.floor(2 + waveNum * 0.25), 0.85)
		pushGroup("giant", math.max(1, math.floor(waveNum * 0.16)), 2.20)
	end
	if waveNum >= 13 then
		pushGroup("screamer", math.floor(1 + waveNum * 0.2), 1.40)
	end
	if waveNum >= 14 then
		pushGroup("regen", math.floor(1 + waveNum * 0.22), 1.45)
	end
	if waveNum >= 15 then
		pushGroup("shielded", math.floor(2 + waveNum * 0.24), 1.25)
	end
	if waveNum >= 18 then
		pushGroup("commander", math.max(1, math.floor(waveNum * 0.14)), 1.90)
	end

	-- Chefes em Ondas-Chave (Onda 15, 20, 25, 30, 35, 40 e a cada 5 ondas no Infinito)
	if waveNum == 15 or waveNum == 30 or (waveNum > 40 and waveNum % 5 == 0) then
		pushGroup("speedboss", if waveNum >= 30 then 2 else 1, 2.50)
	end
	if waveNum == 20 or waveNum == 25 or waveNum == 35 or (waveNum > 40 and waveNum % 5 == 0) then
		pushGroup("colossus", if waveNum >= 35 then 2 else 1, 3.00)
	end
	if waveNum == 40 or (waveNum > 40 and waveNum % 10 == 0) then
		pushGroup("nemesis", 1 + math.floor(math.max(0, waveNum - 40) / 15), 3.80)
	end

	return queue
end

-- ============================================================================
-- 9. MAPAS 3D PROCEDURAIS (WAYPOINTS 3D, BARREIRAS FÍSICAS E TEMAS)
-- ============================================================================
-- Coordenadas em studs no plano XZ (Y = altura da superfície = 2)
GameConfig.Maps = {
	metro = {
		Id = "metro",
		Name = "Metrô Subterrâneo",
		Difficulty = "Normal",
		FloorColor = Color3.fromRGB(19, 30, 48),
		TrackColor = Color3.fromRGB(37, 47, 61),
		AccentColor = Color3.fromRGB(56, 189, 248),
		Ambient = Color3.fromRGB(24, 38, 62),
		Waypoints = {
			Vector3.new(-110, 2, -20),
			Vector3.new(-65, 2, -20),
			Vector3.new(-50, 2, -55),
			Vector3.new(-5, 2, -55),
			Vector3.new(10, 2, 48),
			Vector3.new(50, 2, 48),
			Vector3.new(62, 2, -38),
			Vector3.new(95, 2, -38),
			Vector3.new(105, 2, 15),
			Vector3.new(122, 2, 0),
		},
		-- Barreiras Físicas 3D que bloqueiam a Linha de Visão (Workspace:Raycast) do Sniper e Direcional
		Barriers = {
			{ Id = "bar_1", Name = "Vagão Blindado Descarrilado", Position = Vector3.new(-28, 6, -16), Size = Vector3.new(14, 10, 22), Cost = 240, Kind = "MetroWagon" },
			{ Id = "bar_2", Name = "Pilar de Concreto Subterrâneo", Position = Vector3.new(32, 8, 6), Size = Vector3.new(11, 14, 11), Cost = 260, Kind = "ConcretePillar" },
			{ Id = "bar_3", Name = "Gerador Blindado de Linha", Position = Vector3.new(78, 6, -6), Size = Vector3.new(13, 10, 14), Cost = 290, Kind = "GeneratorBlock" },
		},
	},
	forest = {
		Id = "forest",
		Name = "Floresta Contaminada",
		Difficulty = "Fácil",
		FloorColor = Color3.fromRGB(22, 50, 30),
		TrackColor = Color3.fromRGB(92, 68, 44),
		AccentColor = Color3.fromRGB(74, 222, 128),
		Ambient = Color3.fromRGB(26, 48, 32),
		Waypoints = {
			Vector3.new(-110, 2, -45),
			Vector3.new(-60, 2, -45),
			Vector3.new(-35, 2, 20),
			Vector3.new(15, 2, 20),
			Vector3.new(30, 2, -48),
			Vector3.new(75, 2, -48),
			Vector3.new(85, 2, 42),
			Vector3.new(112, 2, 42),
			Vector3.new(122, 2, 0),
		},
		Barriers = {
			{ Id = "bar_1", Name = "Monólito Rochoso Coberto de Musgo", Position = Vector3.new(-10, 7, -15), Size = Vector3.new(13, 12, 13), Cost = 210, Kind = "RockMonolith" },
			{ Id = "bar_2", Name = "Muro de Contenção Florestal", Position = Vector3.new(54, 6, -4), Size = Vector3.new(12, 10, 18), Cost = 250, Kind = "ContainmentWall" },
			{ Id = "bar_3", Name = "Caminhão Militar Abandonado", Position = Vector3.new(96, 6, -10), Size = Vector3.new(12, 10, 16), Cost = 270, Kind = "MetroWagon" },
		},
	},
	industrial = {
		Id = "industrial",
		Name = "Complexo Bio-Industrial",
		Difficulty = "Difícil",
		FloorColor = Color3.fromRGB(42, 34, 30),
		TrackColor = Color3.fromRGB(58, 62, 66),
		AccentColor = Color3.fromRGB(250, 204, 21),
		Ambient = Color3.fromRGB(48, 38, 30),
		Waypoints = {
			Vector3.new(-110, 2, 35),
			Vector3.new(-45, 2, 35),
			Vector3.new(-45, 2, -45),
			Vector3.new(25, 2, -45),
			Vector3.new(25, 2, 45),
			Vector3.new(85, 2, 45),
			Vector3.new(85, 2, -25),
			Vector3.new(122, 2, 0),
		},
		Barriers = {
			{ Id = "bar_1", Name = "Caldeira Siderúrgica", Position = Vector3.new(-12, 8, -5), Size = Vector3.new(14, 14, 14), Cost = 250, Kind = "GeneratorBlock" },
			{ Id = "bar_2", Name = "Pilar Blindado do Reator", Position = Vector3.new(55, 8, 5), Size = Vector3.new(12, 14, 12), Cost = 280, Kind = "ConcretePillar" },
		},
	},
}

return GameConfig
