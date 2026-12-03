'use strict';
const fs = require('fs');
const path = require('path');

const base = __dirname;
function cdata(rel) {
  const s = fs.readFileSync(path.join(base, rel), 'utf8').replace(/\]\]>/g, ']]]]><![CDATA[>');
  return '<![CDATA[' + s + ']]>';
}

const xml = [
  '<?xml version="1.0" encoding="utf-8"?>',
  '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">',
  '  <External>null</External>',
  '  <External>nil</External>',
  '  <Item class="Workspace" referent="RBX_WORKSPACE">',
  '    <Properties>',
  '      <string name="Name">Workspace</string>',
  '      <bool name="FilteringEnabled">true</bool>',
  '    </Properties>',
  '  </Item>',
  '  <Item class="ReplicatedStorage" referent="RBX_REPSTORAGE">',
  '    <Properties><string name="Name">ReplicatedStorage</string></Properties>',
  '    <Item class="ModuleScript" referent="RBX_MOD_CFG"><Properties><string name="Name">GameConfig</string><ProtectedString name="Source">' + cdata('ReplicatedStorage/GameConfig.lua') + '</ProtectedString></Properties></Item>',
  '    <Item class="ModuleScript" referent="RBX_MOD_BLD"><Properties><string name="Name">ProceduralBuilder3D</string><ProtectedString name="Source">' + cdata('ReplicatedStorage/ProceduralBuilder3D.lua') + '</ProtectedString></Properties></Item>',
  '    <Item class="ModuleScript" referent="RBX_MOD_LOS"><Properties><string name="Name">LineOfSight3D</string><ProtectedString name="Source">' + cdata('ReplicatedStorage/LineOfSight3D.lua') + '</ProtectedString></Properties></Item>',
  '  </Item>',
  '  <Item class="ServerScriptService" referent="RBX_SSS">',
  '    <Properties><string name="Name">ServerScriptService</string></Properties>',
  '    <Item class="Script" referent="RBX_SRV_DATA"><Properties><string name="Name">DataAndLeaderboardService</string><ProtectedString name="Source">' + cdata('ServerScriptService/DataAndLeaderboardService.server.lua') + '</ProtectedString></Properties></Item>',
  '    <Item class="Script" referent="RBX_SRV_GAME"><Properties><string name="Name">GameServer</string><ProtectedString name="Source">' + cdata('ServerScriptService/GameServer.server.lua') + '</ProtectedString></Properties></Item>',
  '  </Item>',
  '  <Item class="StarterGui" referent="RBX_SGUI">',
  '    <Properties><string name="Name">StarterGui</string></Properties>',
  '    <Item class="LocalScript" referent="RBX_LOC_UI"><Properties><string name="Name">QuarentenaZ_UI</string><ProtectedString name="Source">' + cdata('StarterGui/QuarentenaZ_UI.client.lua') + '</ProtectedString></Properties></Item>',
  '  </Item>',
  '  <Item class="StarterPlayer" referent="RBX_SPLAYER">',
  '    <Properties><string name="Name">StarterPlayer</string></Properties>',
  '    <Item class="StarterPlayerScripts" referent="RBX_SPS">',
  '      <Properties><string name="Name">StarterPlayerScripts</string></Properties>',
  '      <Item class="LocalScript" referent="RBX_LOC_CAM"><Properties><string name="Name">TacticalClient</string><ProtectedString name="Source">' + cdata('StarterPlayer/StarterPlayerScripts/TacticalClient.client.lua') + '</ProtectedString></Properties></Item>',
  '    </Item>',
  '  </Item>',
  '</roblox>'
].join('\n');

const out = path.join(base, 'QuarentenaZ_Roblox3D.rbxlx');
fs.writeFileSync(out, xml, 'utf8');
console.log('Arquivo do Roblox Studio criado com sucesso:', out, '(' + fs.statSync(out).size + ' bytes)');
