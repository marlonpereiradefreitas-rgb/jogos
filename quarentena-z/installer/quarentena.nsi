; Quarentena Z - instalador proprio (janela sem moldura, arte do jogo).
; Nao compile direto: use  node installer/build.js  (gera build.nsh com a versao e a lista de arquivos).
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
RequestExecutionLevel user

!include "LogicLib.nsh"
!include "nsDialogs.nsh"
!include "WinMessages.nsh"
!include "FileFunc.nsh"
!include "WordFunc.nsh"
!include "${BUILD_NSH}"

!define APP "Quarentena Z"
!define EXE "Quarentena Z.exe"
!define UNEXE "Uninstall Quarentena Z.exe"
; mesmo identificador das versoes anteriores (electron-builder): a atualizacao acontece por cima
!define GUID "6c9f4a44-89c8-535b-96f2-95f800cb7b51"
!define REG_APP "Software\${GUID}"
!define REG_UN "Software\Microsoft\Windows\CurrentVersion\Uninstall\${GUID}"

Name "${APP}"
Caption "${APP} - Instalador"
UninstallCaption "${APP} - Desinstalar"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${APP}"
Icon "${ROOT}${SEP}assets${SEP}icon.ico"
UninstallIcon "${ROOT}${SEP}assets${SEP}icon.ico"
BrandingText " "
ShowInstDetails nevershow
ShowUninstDetails nevershow

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1046 "ProductName" "${APP}"
VIAddVersionKey /LANG=1046 "CompanyName" "Quarentena Z Studio"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do ${APP}"
VIAddVersionKey /LANG=1046 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1046 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "Quarentena Z Studio"

Var Scale      ; 100, 125, 150 ou 200
Var WinW
Var WinH
Var Dlg
Var Bg
Var PathLabel
Var StatusLabel
Var StageText
Var Bar
Var WantShortcut    ; 1 = criar atalho na area de trabalho
Var hGoState
Var HotCtl     ; botao sob o mouse
Var Buttons    ; "handle:nome;" de cada botao da tela atual
Var Font

Page custom WelcomePage WelcomeLeave
Page instfiles "" InstShow
Page custom DonePage
UninstPage custom un.ConfirmPage
UninstPage instfiles "" un.InstShow

LoadLanguageFile "${NSISDIR}\Contrib\Language files\PortugueseBR.nlf"

; ---------------------------------------------------------------- janela
!macro COMMON_FUNCS un
; x y w h em pixels da arte (escala 100) -> $R1..$R4 ja na escala da tela
Function ${un}Px
  IntOp $R1 $R1 * $Scale
  IntOp $R1 $R1 / 100
  IntOp $R2 $R2 * $Scale
  IntOp $R2 $R2 / 100
  IntOp $R3 $R3 * $Scale
  IntOp $R3 $R3 / 100
  IntOp $R4 $R4 * $Scale
  IntOp $R4 $R4 / 100
FunctionEnd

; escolhe a escala pelo zoom do Windows, sem deixar a janela maior que a tela
Function ${un}PickScale
  System::Call 'user32::GetDC(p 0) p .r0'
  System::Call 'gdi32::GetDeviceCaps(p r0, i 88) i .r1'
  System::Call 'user32::ReleaseDC(p 0, p r0)'
  System::Call 'user32::GetSystemMetrics(i 0) i .r2'
  System::Call 'user32::GetSystemMetrics(i 1) i .r3'
  ${If} $1 >= 180
    StrCpy $Scale 200
  ${ElseIf} $1 >= 132
    StrCpy $Scale 150
  ${ElseIf} $1 >= 110
    StrCpy $Scale 125
  ${Else}
    StrCpy $Scale 100
  ${EndIf}
  ${If} $Scale = 200
    ${If} $2 < 1820
    ${OrIf} $3 < 1160
      StrCpy $Scale 150
    ${EndIf}
  ${EndIf}
  ${If} $Scale = 150
    ${If} $2 < 1370
    ${OrIf} $3 < 880
      StrCpy $Scale 125
    ${EndIf}
  ${EndIf}
  ${If} $Scale = 125
    ${If} $2 < 1140
    ${OrIf} $3 < 740
      StrCpy $Scale 100
    ${EndIf}
  ${EndIf}
  IntOp $WinW 900 * $Scale
  IntOp $WinW $WinW / 100
  IntOp $WinH 560 * $Scale
  IntOp $WinH $WinH / 100
  InitPluginsDir
  SetOutPath "$PLUGINSDIR"
  ${If} $Scale = 200
    File "${ROOT}${SEP}installer${SEP}art${SEP}200${SEP}*.jpg"
  ${ElseIf} $Scale = 150
    File "${ROOT}${SEP}installer${SEP}art${SEP}150${SEP}*.jpg"
  ${ElseIf} $Scale = 125
    File "${ROOT}${SEP}installer${SEP}art${SEP}125${SEP}*.jpg"
  ${Else}
    File "${ROOT}${SEP}installer${SEP}art${SEP}100${SEP}*.jpg"
  ${EndIf}
  CreateFont $Font "Segoe UI" 9 600
FunctionEnd

; janela sem barra de titulo, centralizada, com cantos arredondados no Windows 11
Function ${un}SkinWindow
  System::Call 'user32::SetWindowLong(p $HWNDPARENT, i -16, i 0x820A0000)'
  System::Call 'user32::GetSystemMetrics(i 0) i .r0'
  System::Call 'user32::GetSystemMetrics(i 1) i .r1'
  IntOp $0 $0 - $WinW
  IntOp $0 $0 / 2
  IntOp $1 $1 - $WinH
  IntOp $1 $1 / 2
  System::Call 'user32::SetWindowPos(p $HWNDPARENT, p 0, i r0, i r1, i $WinW, i $WinH, i 0x24)'
  System::Call 'dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)'
  ; os controles padrao saem de vista; Enter e Esc continuam funcionando
  StrCpy $2 0
  ${Do}
    IntOp $2 $2 + 1
    ${If} $2 > 3
      ${ExitDo}
    ${EndIf}
    GetDlgItem $0 $HWNDPARENT $2
    System::Call 'user32::SetWindowPos(p r0, p 0, i -4000, i -4000, i 1, i 1, i 0x14)'
  ${Loop}
  ${ForEach} $2 1028 1046 + 1
    GetDlgItem $0 $HWNDPARENT $2
    ${If} $2 != 1044
      ShowWindow $0 ${SW_HIDE}
    ${EndIf}
  ${Next}
  ShowWindow $0 ${SW_HIDE}
  GetDlgItem $0 $HWNDPARENT 1256
  ShowWindow $0 ${SW_HIDE}
FunctionEnd

; carrega um JPG da pasta temporaria como bitmap (GDI+) -> $R0
Function ${un}LoadJpg
  Exch $0
  Push $1
  Push $2
  System::Call 'gdiplus::GdipCreateBitmapFromFile(w "$PLUGINSDIR\$0.jpg", *p .r1) i .r2'
  StrCpy $R0 0
  ${If} $2 = 0
    System::Call 'gdiplus::GdipCreateHBITMAPFromBitmap(p r1, *p .R0, i 0xFF0A0E17)'
    System::Call 'gdiplus::GdipDisposeImage(p r1)'
  ${EndIf}
  Pop $2
  Pop $1
  Pop $0
FunctionEnd

Function ${un}StartGdiplus
  System::Call 'kernel32::LoadLibrary(t "gdiplus.dll")'
  System::Call '*(i 1, p 0, i 0, i 0) p .r1'
  System::Call 'gdiplus::GdiplusStartup(*p .r0, p r1, p 0)'
  System::Free $1
FunctionEnd

; troca a imagem de um controle ($0 = controle, $1 = nome) liberando a anterior
Function ${un}SetArt
  Push $R0
  Push $1
  Call ${un}LoadJpg
  ${If} $R0 <> 0
    SendMessage $0 0x172 0 $R0 $R0
    ${If} $R0 <> 0
      System::Call 'gdi32::DeleteObject(p R0)'
    ${EndIf}
  ${EndIf}
  Pop $R0
FunctionEnd

; cria um controle de imagem em $Dlg ($R1..$R4 = area, $1 = nome) -> $0
Function ${un}ArtCtl
  Call ${un}Px
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x5400010E, i R1, i R2, i R3, i R4, p $Dlg, p 0, p 0, p 0) p .r0'
  Call ${un}SetArt
FunctionEnd

; o mesmo, criado pelo nsDialogs (recebe cliques)
Function ${un}DialogArt
  Call ${un}Px
  nsDialogs::CreateControl STATIC 0x5400010E 0 $R1 $R2 $R3 $R4 ""
  Pop $0
  Call ${un}SetArt
FunctionEnd

Function ${un}Background
  Exch $1
  StrCpy $R1 0
  StrCpy $R2 0
  StrCpy $R3 900
  StrCpy $R4 560
  Call ${un}DialogArt
  StrCpy $Bg $0
  System::Call 'user32::SetWindowPos(p r0, p 1, i 0, i 0, i 0, i 0, i 0x13)' ; para tras
  Pop $1
FunctionEnd

; clique no fundo arrasta a janela
Function ${un}Drag
  Pop $0
  System::Call 'user32::ReleaseCapture()'
  SendMessage $HWNDPARENT 0xA1 2 0
FunctionEnd

Function ${un}OnClose
  Pop $0
  SendMessage $HWNDPARENT ${WM_CLOSE} 0 0
FunctionEnd

Function ${un}OnMin
  Pop $0
  ShowWindow $HWNDPARENT ${SW_MINIMIZE}
FunctionEnd

; botao desenhado: nome em $1, area em $R1..$R4 -> $0
Function ${un}ArtButton
  Call ${un}DialogArt
  System::Call 'user32::SetWindowPos(p r0, p 0, i 0, i 0, i 0, i 0, i 0x13)'
  StrCpy $Buttons "$Buttons$0:$1;"
FunctionEnd

; troca para a versao iluminada o botao que esta sob o mouse
Function ${un}Hover
  System::Call '*(i 0, i 0) p .r1'
  System::Call 'user32::GetCursorPos(p r1)'
  System::Call '*$1(i .r2, i .r3)'
  System::Free $1
  System::Call 'user32::WindowFromPoint(i r2, i r3) p .r4'
  ${If} $4 == $HotCtl
    Return
  ${EndIf}
  ; procura os botoes "handle:nome;" e aplica normal ou aceso
  StrCpy $5 $Buttons
  ${Do}
    ${If} $5 == ""
      ${ExitDo}
    ${EndIf}
    StrCpy $6 ""   ; handle
    StrCpy $7 ""   ; nome
    StrCpy $8 0    ; 0 = lendo o handle, 1 = lendo o nome
    ${Do}
      StrCpy $9 $5 1
      StrCpy $5 $5 "" 1
      ${If} $9 == ";"
      ${OrIf} $9 == ""
        ${ExitDo}
      ${ElseIf} $9 == ":"
        StrCpy $8 1
      ${ElseIf} $8 = 0
        StrCpy $6 "$6$9"
      ${Else}
        StrCpy $7 "$7$9"
      ${EndIf}
    ${Loop}
    ${If} $6 == $4
      StrCpy $0 $6
      StrCpy $1 "$7_h"
      Call ${un}SetArt
    ${ElseIf} $6 == $HotCtl
      StrCpy $0 $6
      StrCpy $1 "$7"
      Call ${un}SetArt
    ${EndIf}
  ${Loop}
  StrCpy $HotCtl $4
FunctionEnd

; pagina propria ocupando a janela inteira
Function ${un}NewScreen
  nsDialogs::Create 1018
  Pop $Dlg
  ${If} $Dlg == error
    Abort
  ${EndIf}
  System::Call 'user32::SetWindowPos(p $Dlg, p 0, i 0, i 0, i $WinW, i $WinH, i 0x14)'
  StrCpy $Buttons ""
  StrCpy $HotCtl 0
FunctionEnd

Function ${un}CopyArt
  Exch $1
  StrCpy $R1 0
  StrCpy $R2 0
  StrCpy $R3 900
  StrCpy $R4 560
  Call ${un}ArtCtl
  StrCpy $Bg $0
  System::Call 'user32::SetWindowPos(p r0, p 1, i 0, i 0, i 0, i 0, i 0x13)'
  Pop $1
FunctionEnd

; tela de copia: arte de fundo + barra + linha de status
Function ${un}CopyScreen
  FindWindow $Dlg "#32770" "" $HWNDPARENT
  System::Call 'user32::SetWindowPos(p $Dlg, p 0, i 0, i 0, i $WinW, i $WinH, i 0x14)'
  ${ForEach} $2 1000 1060 + 1
    GetDlgItem $0 $Dlg $2
    ShowWindow $0 ${SW_HIDE}
  ${Next}
  StrCpy $Buttons ""
  StrCpy $HotCtl 0
  ; barra propria, sem o tema do Windows, nas cores do jogo (formato BGR)
  StrCpy $R1 48
  StrCpy $R2 482
  StrCpy $R3 804
  StrCpy $R4 20
  Call ${un}Px
  System::Call 'user32::CreateWindowEx(i 0, t "msctls_progress32", t "", i 0x54000001, i R1, i R2, i R3, i R4, p $Dlg, p 0, p 0, p 0) p .r0'
  StrCpy $Bar $0
  System::Call 'uxtheme::SetWindowTheme(p $Bar, w " ", w " ")'
  SendMessage $Bar 0x409 0 0x1F8AFF
  SendMessage $Bar 0x2001 0 0x2E1D13
  StrCpy $R1 48
  StrCpy $R2 516
  StrCpy $R3 804
  StrCpy $R4 24
  Call ${un}Px
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "", i 0x54000000, i R1, i R2, i R3, i R4, p $Dlg, p 0, p 0, p 0) p .r0'
  StrCpy $StatusLabel $0
  SendMessage $StatusLabel ${WM_SETFONT} $Font 1
  SetCtlColors $StatusLabel 0xDFE8F7 0x0A0E17
FunctionEnd
!macroend

!insertmacro COMMON_FUNCS ""
!insertmacro COMMON_FUNCS "un."

; ---------------------------------------------------------------- instalacao
Function .onInit
  SetShellVarContext current
  StrCpy $WantShortcut 1
  ReadRegStr $0 HKCU "${REG_APP}" "InstallLocation"
  ${If} $0 != ""
  ${AndIf} $INSTDIR == "$LOCALAPPDATA\Programs\${APP}"   ; /D= na linha de comando tem prioridade
    StrCpy $INSTDIR $0
  ${EndIf}
  IfSilent done
    Call PickScale
    Call StartGdiplus
  done:
FunctionEnd

Function .onGUIInit
  Call SkinWindow
FunctionEnd

Function WelcomePage
  Call NewScreen
  StrCpy $R1 596
  StrCpy $R2 464
  StrCpy $R3 264
  StrCpy $R4 64
  StrCpy $1 "go"
  Call ArtButton
  ${NSD_OnClick} $0 OnGo
  StrCpy $R1 424
  StrCpy $R2 477
  StrCpy $R3 100
  StrCpy $R4 34
  StrCpy $1 "change"
  Call ArtButton
  ${NSD_OnClick} $0 OnChange
  StrCpy $R1 40
  StrCpy $R2 520
  StrCpy $R3 280
  StrCpy $R4 26
  ${If} $WantShortcut = 1
    StrCpy $1 "chkOn"
  ${Else}
    StrCpy $1 "chkOff"
  ${EndIf}
  Call ArtButton
  StrCpy $hGoState $0
  ${NSD_OnClick} $0 OnCheck
  Call WindowButtons

  StrCpy $R1 48
  StrCpy $R2 484
  StrCpy $R3 356
  StrCpy $R4 21
  Call Px
  System::Call 'user32::CreateWindowEx(i 0, t "STATIC", t "$INSTDIR", i 0x54004000, i R1, i R2, i R3, i R4, p $Dlg, p 0, p 0, p 0) p .r0'
  StrCpy $PathLabel $0
  SendMessage $PathLabel ${WM_SETFONT} $Font 1
  SetCtlColors $PathLabel 0xDFE8F7 0x131A29

  Push "welcome"
  Call Background
  ${NSD_OnClick} $Bg Drag
  ${NSD_CreateTimer} Hover 60
  nsDialogs::Show
  ${NSD_KillTimer} Hover
FunctionEnd

Function WindowButtons
  StrCpy $R1 810
  StrCpy $R2 10
  StrCpy $R3 36
  StrCpy $R4 30
  StrCpy $1 "min"
  Call ArtButton
  ${NSD_OnClick} $0 OnMin
  StrCpy $R1 852
  StrCpy $R2 10
  StrCpy $R3 36
  StrCpy $R4 30
  StrCpy $1 "close"
  Call ArtButton
  ${NSD_OnClick} $0 OnClose
FunctionEnd

Function OnGo
  Pop $0
  SendMessage $HWNDPARENT ${WM_COMMAND} 1 0
FunctionEnd

Function OnCheck
  Pop $0
  ${If} $WantShortcut = 1
    StrCpy $WantShortcut 0
    StrCpy $1 "chkOff"
  ${Else}
    StrCpy $WantShortcut 1
    StrCpy $1 "chkOn"
  ${EndIf}
  ; o nome do botao muda junto, para o efeito do mouse usar a imagem certa
  ${If} $1 == "chkOff"
    ${WordReplace} "$Buttons" "$hGoState:chkOn;" "$hGoState:chkOff;" "+" $Buttons
  ${Else}
    ${WordReplace} "$Buttons" "$hGoState:chkOff;" "$hGoState:chkOn;" "+" $Buttons
  ${EndIf}
  StrCpy $0 $hGoState
  Call SetArt
FunctionEnd

Function OnChange
  Pop $0
  nsDialogs::SelectFolderDialog "Escolha onde instalar o ${APP}" "$INSTDIR"
  Pop $0
  ${If} $0 == error
    Return
  ${EndIf}
  ; o jogo sempre fica numa pasta propria
  StrCpy $1 $0 "" -1
  ${If} $1 == "\"
    StrCpy $0 $0 -1
  ${EndIf}
  ${GetFileName} $0 $1
  ${If} $1 != "${APP}"
    StrCpy $0 "$0\${APP}"
  ${EndIf}
  StrCpy $INSTDIR $0
  ${NSD_SetText} $PathLabel $INSTDIR
FunctionEnd

; o jogo aberto impede a copia
Function CheckRunning
  retry:
  ${IfNot} ${FileExists} "$INSTDIR\${EXE}"
    Return
  ${EndIf}
  ClearErrors
  FileOpen $0 "$INSTDIR\${EXE}" a
  ${IfNot} ${Errors}
    FileClose $0
    Return
  ${EndIf}
  MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "O ${APP} esta aberto. Feche o jogo e clique em Repetir." /SD IDCANCEL IDRETRY retry
  SetErrorLevel 1
  Quit
FunctionEnd

Function WelcomeLeave
  Call CheckRunning
FunctionEnd

; imagem de fundo das telas de copia (atras da barra e do texto)
Function InstShow
  Call CopyScreen
  Push "s1"
  Call CopyArt
  SetAutoClose true
FunctionEnd

!macro STAGE art text
  IfSilent +5
    StrCpy $0 $Bg
    StrCpy $1 "${art}"
    Call SetArt
    StrCpy $StageText "${text}"
!macroend

!macro PROGRESS pct
  IfSilent +3
    SendMessage $Bar 0x402 ${pct} 0
    SendMessage $StatusLabel ${WM_SETTEXT} 0 "STR:$StageText...  ${pct}%"
!macroend

; junta um pedaco do executavel no arquivo final ($0) usando o buffer $2
!macro APPEND part
  System::Call 'kernel32::CreateFile(t "${part}", i 0x80000000, i 1, p 0, i 3, i 0x80, p 0) p .r1'
  ${Do}
    System::Call 'kernel32::ReadFile(p r1, p r2, i 1048576, *i .r3, p 0)'
    ${If} $3 = 0
      ${ExitDo}
    ${EndIf}
    System::Call 'kernel32::WriteFile(p r0, p r2, i r3, *i .r4, p 0)'
    ${If} $4 != $3
      ${ExitDo}
    ${EndIf}
  ${Loop}
  System::Call 'kernel32::CloseHandle(p r1)'
  Delete "${part}"
!macroend

Section "jogo"
  SetShellVarContext current
  IfSilent 0 +2
    Call CheckRunning
  SetOverwrite on
  ; restos do instalador antigo: auxiliar e copia de 78 MB guardada em cache
  Delete "$INSTDIR\resources\elevate.exe"
  Delete "$LOCALAPPDATA\quarentena-z-updater\installer.exe"
  RMDir "$LOCALAPPDATA\quarentena-z-updater"
  !insertmacro INSTALL_FILES

  SetOutPath "$INSTDIR"
  System::Call 'kernel32::CreateFile(t "$INSTDIR\${EXE}", i 0x40000000, i 0, p 0, i 2, i 0x80, p 0) p .r0'
  System::Alloc 1048576
  Pop $2
  !insertmacro JOIN_MAIN
  System::Free $2
  System::Call 'kernel32::CloseHandle(p r0)'
  ${GetSize} "$INSTDIR" "/M=${EXE} /S=0B /G=0" $0 $1 $3
  ${If} $0 != ${MAIN_SIZE}
    Delete "$INSTDIR\${EXE}"
    MessageBox MB_ICONSTOP "Nao foi possivel concluir a copia. Verifique o espaco em disco e tente de novo." /SD IDOK
    SetErrorLevel 2
    Quit
  ${EndIf}
  !insertmacro PROGRESS 100

  IfSilent +2
    SendMessage $StatusLabel ${WM_SETTEXT} 0 "STR:Criando os atalhos..."
  SetOutPath "$INSTDIR"
  WriteUninstaller "$INSTDIR\${UNEXE}"
  CreateShortCut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 "" "" "Quarentena Z - tower defense de zumbis"
  ${If} $WantShortcut = 1
    CreateShortCut "$DESKTOP\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 "" "" "Quarentena Z - tower defense de zumbis"
  ${EndIf}
  WriteRegStr HKCU "${REG_APP}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REG_APP}" "ShortcutName" "${APP}"
  WriteRegStr HKCU "${REG_UN}" "DisplayName" "${APP} ${VERSION}"
  WriteRegStr HKCU "${REG_UN}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REG_UN}" "Publisher" "Quarentena Z Studio"
  WriteRegStr HKCU "${REG_UN}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKCU "${REG_UN}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REG_UN}" "UninstallString" '"$INSTDIR\${UNEXE}"'
  WriteRegStr HKCU "${REG_UN}" "QuietUninstallString" '"$INSTDIR\${UNEXE}" /S'
  WriteRegDWORD HKCU "${REG_UN}" "EstimatedSize" ${SIZE_KB}
  WriteRegDWORD HKCU "${REG_UN}" "NoModify" 1
  WriteRegDWORD HKCU "${REG_UN}" "NoRepair" 1
  System::Call 'shell32::SHChangeNotify(i 0x8000000, i 0, p 0, p 0)'
SectionEnd

Function DonePage
  Call NewScreen
  StrCpy $R1 300
  StrCpy $R2 458
  StrCpy $R3 300
  StrCpy $R4 62
  StrCpy $1 "play"
  Call ArtButton
  ${NSD_OnClick} $0 OnPlay
  StrCpy $R1 390
  StrCpy $R2 527
  StrCpy $R3 120
  StrCpy $R4 24
  StrCpy $1 "later"
  Call ArtButton
  ${NSD_OnClick} $0 OnFinish
  StrCpy $R1 810
  StrCpy $R2 10
  StrCpy $R3 36
  StrCpy $R4 30
  StrCpy $1 "min"
  Call ArtButton
  ${NSD_OnClick} $0 OnMin
  StrCpy $R1 852
  StrCpy $R2 10
  StrCpy $R3 36
  StrCpy $R4 30
  StrCpy $1 "close"
  Call ArtButton
  ${NSD_OnClick} $0 OnFinish
  Push "done"
  Call Background
  ${NSD_OnClick} $Bg Drag
  ${NSD_CreateTimer} Hover 60
  nsDialogs::Show
  ${NSD_KillTimer} Hover
FunctionEnd

Function OnPlay
  Pop $0
  SetOutPath "$INSTDIR"
  Exec '"$INSTDIR\${EXE}"'
  SendMessage $HWNDPARENT ${WM_COMMAND} 1 0
FunctionEnd

Function OnFinish
  Pop $0
  SendMessage $HWNDPARENT ${WM_COMMAND} 1 0
FunctionEnd

; ---------------------------------------------------------------- remocao
Function un.onInit
  SetShellVarContext current
  IfSilent done
    Call un.PickScale
    Call un.StartGdiplus
  done:
FunctionEnd

Function un.onGUIInit
  Call un.SkinWindow
FunctionEnd

Function un.ConfirmPage
  Call un.NewScreen
  StrCpy $R1 596
  StrCpy $R2 464
  StrCpy $R3 264
  StrCpy $R4 64
  StrCpy $1 "remove"
  Call un.ArtButton
  ${NSD_OnClick} $0 un.OnRemove
  StrCpy $R1 420
  StrCpy $R2 473
  StrCpy $R3 150
  StrCpy $R4 46
  StrCpy $1 "cancel"
  Call un.ArtButton
  ${NSD_OnClick} $0 un.OnClose
  StrCpy $R1 810
  StrCpy $R2 10
  StrCpy $R3 36
  StrCpy $R4 30
  StrCpy $1 "min"
  Call un.ArtButton
  ${NSD_OnClick} $0 un.OnMin
  StrCpy $R1 852
  StrCpy $R2 10
  StrCpy $R3 36
  StrCpy $R4 30
  StrCpy $1 "close"
  Call un.ArtButton
  ${NSD_OnClick} $0 un.OnClose
  Push "un"
  Call un.Background
  ${NSD_OnClick} $Bg un.Drag
  ${NSD_CreateTimer} un.Hover 60
  nsDialogs::Show
  ${NSD_KillTimer} un.Hover
FunctionEnd

Function un.OnRemove
  Pop $0
  SendMessage $HWNDPARENT ${WM_COMMAND} 1 0
FunctionEnd

Function un.InstShow
  Call un.CopyScreen
  Push "un"
  Call un.CopyArt
  SendMessage $StatusLabel ${WM_SETTEXT} 0 "STR:Removendo o jogo..."
  SendMessage $Bar 0x402 60 0
  SetAutoClose true
FunctionEnd

Section "Uninstall"
  SetShellVarContext current
  retry:
  ${If} ${FileExists} "$INSTDIR\${EXE}"
    ClearErrors
    FileOpen $0 "$INSTDIR\${EXE}" a
    ${If} ${Errors}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "O ${APP} esta aberto. Feche o jogo e clique em Repetir." /SD IDCANCEL IDRETRY retry
      SetErrorLevel 1
      Quit
    ${EndIf}
    FileClose $0
  ${EndIf}
  ; apaga somente o que o instalador colocou; o progresso salvo (%APPDATA%) fica
  !insertmacro UNINSTALL_FILES
  Delete "$INSTDIR\${UNEXE}"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  DeleteRegKey HKCU "${REG_UN}"
  DeleteRegKey HKCU "${REG_APP}"
  System::Call 'shell32::SHChangeNotify(i 0x8000000, i 0, p 0, p 0)'
SectionEnd
