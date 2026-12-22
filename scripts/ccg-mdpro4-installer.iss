; Inno Setup script that downloads the CCG MDPro4 expansion and installs it
; into an MDPro4 folder. Re-run any time to update from GitHub Pages.

#define MyAppName "CCG Add-on for MDPro4"
#define MyAppVersion "1.0.0"

[Setup]
AppName={#MyAppName}
AppVersion={#MyAppVersion}
DefaultDirName={localappdata}\MDPro4
AppendDefaultDirName=no
UsePreviousAppDir=yes
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
OutputDir=output
OutputBaseFilename=CCG_MDPro4_Addon_Setup
ArchitecturesAllowed=x86 x64compatible
WizardStyle=modern
Compression=lzma
SolidCompression=yes
Uninstallable=no

[Messages]
SelectDirLabel3=Select the MDPro4 folder. If MDPro4 is installed elsewhere, browse to the folder that contains the game executable.

[Code]
const
  DB_ZIP_URL_PRIMARY = 'https://yugiohccg.github.io/CCG%20Downloads/MDPro4/CCG_MDPro4_Database.zip';
  DB_ZIP_URL_FALLBACK = 'https://raw.githubusercontent.com/YugiohCCG/YugiohCCG.github.io/main/public/CCG%20Downloads/MDPro4/CCG_MDPro4_Database.zip';
  SCRIPTS_URL_PRIMARY = 'https://yugiohccg.github.io/CCG%20Downloads/MDPro4/CCG_MDPro4_Scripts.zip';
  SCRIPTS_URL_FALLBACK = 'https://raw.githubusercontent.com/YugiohCCG/YugiohCCG.github.io/main/public/CCG%20Downloads/MDPro4/CCG_MDPro4_Scripts.zip';
  STRINGS_URL_PRIMARY = 'https://yugiohccg.github.io/CCG%20Downloads/MDPro4/strings.conf';
  STRINGS_URL_FALLBACK = 'https://raw.githubusercontent.com/YugiohCCG/YugiohCCG.github.io/main/public/CCG%20Downloads/MDPro4/strings.conf';
  BANLIST_URL_PRIMARY = 'https://yugiohccg.github.io/CCG%20Downloads/MDPro4/CCG_Banlist.lflist.conf';
  BANLIST_URL_FALLBACK = 'https://raw.githubusercontent.com/YugiohCCG/YugiohCCG.github.io/main/public/CCG%20Downloads/MDPro4/CCG_Banlist.lflist.conf';
  PICS_URL_PRIMARY_FMT = 'https://raw.githubusercontent.com/YugiohCCG/YugiohCCG.github.io/main/public/CCG%%20Downloads/MDPro4/MDPro4_Pics_v%d.zip';
  PICS_URL_FALLBACK_FMT = 'https://yugiohccg.github.io/CCG%%20Downloads/MDPro4/MDPro4_Pics_v%d.zip';
  PICS_PART_COUNT = 3;

function URLDownloadToFile(Caller: Integer; URL, FileName: string; Reserved: Integer; Bind: Integer): Integer;
  external 'URLDownloadToFileW@urlmon.dll stdcall';

function DownloadFile(const URL, DestFile: string): Boolean;
var
  HTTP, Stream: Variant;
begin
  Result := False;
  try
    HTTP := CreateOleObject('WinHttp.WinHttpRequest.5.1');
    HTTP.Option(9) := $00000A00;
    HTTP.Open('GET', URL, False);
    HTTP.SetRequestHeader('User-Agent', 'Mozilla/5.0 (InnoSetup)');
    HTTP.Send;
    if HTTP.status <> 200 then
    begin
      if URLDownloadToFile(0, URL, DestFile, 0, 0) = 0 then
      begin
        Result := True;
        Exit;
      end;
      Exit;
    end;
    Stream := CreateOleObject('ADODB.Stream');
    Stream.Type_ := 1;
    Stream.Open;
    Stream.Write(HTTP.responseBody);
    Stream.SaveToFile(DestFile, 2);
    Stream.Close;
    Result := True;
  except
    if URLDownloadToFile(0, URL, DestFile, 0, 0) = 0 then
      Result := True;
  end;
end;

function PowerShellLiteral(const Value: string): string;
begin
  Result := Value;
  StringChangeEx(Result, '''', '''''', True);
  Result := '''' + Result + '''';
end;

function UnzipFile(const ZipPath, DestDir: string): Boolean;
var
  PowerShellPath, PowerShellArgs: string;
  ResultCode: Integer;
begin
  Result := False;
  ForceDirectories(DestDir);
  PowerShellPath := ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe');
  PowerShellArgs := '-NoProfile -ExecutionPolicy Bypass -Command ' +
    AddQuotes('Expand-Archive -LiteralPath ' + PowerShellLiteral(ZipPath) +
    ' -DestinationPath ' + PowerShellLiteral(DestDir) + ' -Force');
  Result := Exec(PowerShellPath, PowerShellArgs, '', SW_HIDE, ewWaitUntilTerminated, ResultCode) and (ResultCode = 0);
end;

function IsMDProRoot(const RootDir: string): Boolean;
begin
  Result := FileExists(AddBackslash(RootDir) + 'MDPro4.exe') or
    FileExists(AddBackslash(RootDir) + 'MDPro3.exe') or
    DirExists(AddBackslash(RootDir) + 'Expansions');
end;

function FindMDProRoot(const SelectedDir: string): string;
var
  Candidate, ParentDir: string;
  I: Integer;
begin
  Result := '';
  Candidate := SelectedDir;
  for I := 0 to 32 do
  begin
    if IsMDProRoot(Candidate) then
    begin
      Result := Candidate;
      Exit;
    end;
    ParentDir := ExtractFileDir(Candidate);
    if (ParentDir = '') or (CompareText(ParentDir, Candidate) = 0) then
      Break;
    Candidate := ParentDir;
  end;
end;

function NextButtonClick(CurPageID: Integer): Boolean;
var
  RootDir: string;
begin
  Result := True;
  if CurPageID <> wpSelectDir then
    Exit;
  RootDir := FindMDProRoot(WizardDirValue);
  if RootDir = '' then
  begin
    MsgBox('MDPro4 was not found at or near the selected folder.' + #13#10 + #13#10 +
      'Select the folder that contains MDPro4.exe or an Expansions folder.', mbError, MB_OK);
    Result := False;
    Exit;
  end;
  if CompareText(WizardDirValue, RootDir) <> 0 then
    WizardForm.DirEdit.Text := RootDir;
end;

function DownloadOrFail(const Primary, Fallback, Dest, LabelText: string): Boolean;
begin
  Result := DownloadFile(Primary, Dest);
  if not Result then
    Result := DownloadFile(Fallback, Dest);
  if not Result then
    MsgBox(LabelText + ' download failed.', mbError, MB_OK);
end;

function InstallPayload: Boolean;
var
  TempDbZip, TempScriptsZip, TempStrings, TempBanlist, TempPicsZip: string;
  Expansions, ScriptDir, PicsDir: string;
  I: Integer;
begin
  Result := False;
  if not IsMDProRoot(ExpandConstant('{app}')) then
  begin
    MsgBox('The selected folder is not an MDPro4 installation.', mbError, MB_OK);
    Exit;
  end;

  Expansions := ExpandConstant('{app}\Expansions');
  ScriptDir := Expansions + '\script';
  PicsDir := Expansions + '\pics';
  ForceDirectories(Expansions);
  ForceDirectories(ScriptDir);
  ForceDirectories(PicsDir);

  TempDbZip := GetTempDir + 'CCG_MDPro4_Database.zip';
  TempScriptsZip := GetTempDir + 'CCG_MDPro4_Scripts.zip';
  TempStrings := GetTempDir + 'ccg_mdpro4_strings.conf';
  TempBanlist := GetTempDir + 'ccg_mdpro4_banlist.lflist.conf';

  WizardForm.StatusLabel.Caption := 'Downloading MDPro4 database...';
  if not DownloadOrFail(DB_ZIP_URL_PRIMARY, DB_ZIP_URL_FALLBACK, TempDbZip, 'Database') then
    Exit;
  WizardForm.StatusLabel.Caption := 'Downloading MDPro4 scripts...';
  if not DownloadOrFail(SCRIPTS_URL_PRIMARY, SCRIPTS_URL_FALLBACK, TempScriptsZip, 'Scripts') then
    Exit;
  WizardForm.StatusLabel.Caption := 'Downloading archetype strings...';
  if not DownloadOrFail(STRINGS_URL_PRIMARY, STRINGS_URL_FALLBACK, TempStrings, 'Strings') then
    Exit;
  WizardForm.StatusLabel.Caption := 'Downloading banlist...';
  if not DownloadOrFail(BANLIST_URL_PRIMARY, BANLIST_URL_FALLBACK, TempBanlist, 'Banlist') then
    Exit;

  if not UnzipFile(TempDbZip, Expansions) then
  begin
    MsgBox('Failed to extract the MDPro4 database.', mbError, MB_OK);
    Exit;
  end;
  if not UnzipFile(TempScriptsZip, ScriptDir) then
  begin
    MsgBox('Failed to extract the MDPro4 scripts.', mbError, MB_OK);
    Exit;
  end;

  for I := 1 to PICS_PART_COUNT do
  begin
    WizardForm.StatusLabel.Caption := Format('Downloading card images part %d...', [I]);
    TempPicsZip := GetTempDir + Format('ccg_mdpro4_pics_%d.zip', [I]);
    if not DownloadOrFail(Format(PICS_URL_PRIMARY_FMT, [I]), Format(PICS_URL_FALLBACK_FMT, [I]), TempPicsZip, Format('Card images part %d', [I])) then
      Exit;
    if not UnzipFile(TempPicsZip, PicsDir) then
    begin
      MsgBox(Format('Failed to extract card images part %d.', [I]), mbError, MB_OK);
      Exit;
    end;
  end;

  if not CopyFile(TempStrings, Expansions + '\strings.conf', False) then
  begin
    MsgBox('Failed to copy strings.conf into MDPro4.', mbError, MB_OK);
    Exit;
  end;
  ForceDirectories(Expansions + '\lflist');
  if not CopyFile(TempBanlist, Expansions + '\CCG_Banlist.lflist.conf', False) then
  begin
    MsgBox('Failed to copy the CCG banlist into MDPro4.', mbError, MB_OK);
    Exit;
  end;

  Result := True;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then
  begin
    if not InstallPayload then
    begin
      MsgBox('Installation aborted due to download or copy failure.', mbError, MB_OK);
      Abort;
    end;
  end;
end;
