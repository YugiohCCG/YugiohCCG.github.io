; Offline MDPro4 installer. Build it with Inno Setup 6 and
; /DPayload=<folder made by package_mdpro4_install.py> and
; /DBots=<folder made by package_mdpro4_bots.py>.
#define AppVersion "1.2.0"

[Setup]
AppId=CCG_MDPro4_Addon
AppName=CCG Add-on for MDPro4
AppVersion={#AppVersion}
DefaultDirName={code:DefaultGameDirectory}
AppendDefaultDirName=no
UsePreviousAppDir=no
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=output
OutputBaseFilename=CCG_MDPro4_Addon_Setup
WizardStyle=modern
Compression=lzma2/fast
SolidCompression=yes
CloseApplications=no
Uninstallable=no

[Messages]
SelectDirLabel3=Select the folder containing MDPro4.exe. Close MDPro4 before installing.

[Tasks]
Name: "bots"; Description: "Add the nine CCG bots to Solo mode. Your MDPro4 shortcuts will also start the bots' helper, or you get a new desktop shortcut if you have none."

[Files]
Source: "{#Payload}\Expansions\*.cdb"; DestDir: "{app}\Expansions"; Flags: ignoreversion; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Expansions\*.conf"; DestDir: "{app}\Expansions"; Flags: ignoreversion; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Expansions\script\*.lua"; DestDir: "{app}\Expansions\script"; Flags: ignoreversion; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Expansions\pics\*.jpg"; DestDir: "{app}\Expansions\pics"; Flags: ignoreversion nocompression; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Picture\Art\*.jpg"; DestDir: "{app}\Picture\Art"; Flags: ignoreversion nocompression; BeforeInstall: BackUpExistingFile
; The bot rewrites cards.bin from the player's own card data, and players may edit folders.txt, so an update keeps both.
Source: "{#Bots}\AquamarineBot\*"; DestDir: "{app}\AquamarineBot"; Excludes: "\Master\Brain\cards.bin,\Master\Brain\folders.txt"; Flags: ignoreversion recursesubdirs; Tasks: bots; BeforeInstall: BackUpExistingFile
Source: "{#Bots}\AquamarineBot\Master\Brain\cards.bin"; DestDir: "{app}\AquamarineBot\Master\Brain"; Flags: onlyifdoesntexist; Tasks: bots
Source: "{#Bots}\AquamarineBot\Master\Brain\folders.txt"; DestDir: "{app}\AquamarineBot\Master\Brain"; Flags: onlyifdoesntexist; Tasks: bots

[Run]
Filename: "{app}\MDPro4.exe"; WorkingDir: "{app}"; Description: "Launch MDPro4"; Flags: postinstall nowait unchecked skipifsilent; Tasks: not bots
Filename: "{app}\AquamarineBot\AquamarineHelper.exe"; Parameters: "play"; WorkingDir: "{app}"; Description: "Launch MDPro4"; Flags: postinstall nowait unchecked skipifsilent; Tasks: bots

[Code]
var
  BackupRoot: string;

function IsGameDirectory(const Dir: string): Boolean;
begin
  Result := FileExists(AddBackslash(Dir) + 'MDPro4.exe') and
    DirExists(AddBackslash(Dir) + 'MDPro4_Data');
end;

function DefaultGameDirectory(Param: string): string;
begin
  Result := 'D:\MDPro4';
  if IsGameDirectory(Result) then
    Exit;
  Result := 'D:\Games\MDPro4';
  if IsGameDirectory(Result) then
    Exit;
  Result := ExpandConstant('{localappdata}\MDPro4');
end;

function NextButtonClick(PageID: Integer): Boolean;
begin
  Result := True;
  if (PageID = wpSelectDir) and not IsGameDirectory(WizardDirValue) then
  begin
    MsgBox('Select the existing MDPro4 folder that contains MDPro4.exe and MDPro4_Data.', mbError, MB_OK);
    Result := False;
  end;
end;

// Players who turned the bots off keep them off unless they tick the box again.
function BotsTurnedOff(const Root: string): Boolean;
begin
  Result := FileExists(Root + '\AquamarineBot\Bots are off.txt');
end;

procedure CurPageChanged(PageID: Integer);
begin
  if (PageID = wpSelectTasks) and BotsTurnedOff(RemoveBackslashUnlessRoot(WizardDirValue)) then
    WizardSelectTasks('!bots');
end;

function IsRunning(const Name: string): Boolean;
var
  Locator, Service, Processes: Variant;
begin
  Result := False;
  try
    Locator := CreateOleObject('WbemScripting.SWbemLocator');
    Service := Locator.ConnectServer('.', 'root\CIMV2');
    Processes := Service.ExecQuery('SELECT ProcessId FROM Win32_Process WHERE Name = "' + Name + '"');
    Result := Processes.Count > 0;
  except
    Log('Could not look for ' + Name + ': ' + GetExceptionMessage);
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): string;
var
  Root, Stamp: string;
  Suffix, ExitCode: Integer;
begin
  Result := '';
  Root := ExpandConstant('{app}');
  if not IsGameDirectory(Root) then
  begin
    Result := 'The selected folder is missing MDPro4.exe or MDPro4_Data.';
    Exit;
  end;
  if IsRunning('MDPro4.exe') then
  begin
    Result := 'MDPro4 is open. Close it and try again.';
    Exit;
  end;
  // The bots' helper closes a few seconds after the game does.
  if WizardIsTaskSelected('bots') and FileExists(Root + '\AquamarineBot\AquamarineHelper.exe') then
    Exec(ExpandConstant('{sys}\taskkill.exe'), '/F /IM AquamarineHelper.exe', '', SW_HIDE, ewWaitUntilTerminated, ExitCode);
  Stamp := Root + '\CCG-Backups\' + GetDateTimeString('yyyymmdd-hhnnss', '-', ':');
  BackupRoot := Stamp;
  Suffix := 0;
  while DirExists(BackupRoot) do
  begin
    Suffix := Suffix + 1;
    BackupRoot := Stamp + '-' + IntToStr(Suffix);
  end;
end;

procedure BackUpExistingFile;
var
  Root, Destination, BackupFile: string;
begin
  Root := AddBackslash(ExpandConstant('{app}'));
  Destination := ExpandConstant(CurrentFilename);
  if not FileExists(Destination) then
    Exit;
  if CompareText(Copy(Destination, 1, Length(Root)), Root) <> 0 then
    RaiseException('Unexpected destination: ' + Destination);
  BackupFile := AddBackslash(BackupRoot) + Copy(Destination, Length(Root) + 1, Length(Destination));
  if not ForceDirectories(ExtractFileDir(BackupFile)) or not FileCopy(Destination, BackupFile, True) then
    RaiseException('Could not back up ' + Destination);
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  ExitCode: Integer;
begin
  if (CurStep <> ssPostInstall) or not WizardIsTaskSelected('bots') then
    Exit;
  if not Exec(ExpandConstant('{app}\AquamarineBot\AquamarineHelper.exe'), 'setup quiet', ExpandConstant('{app}'),
    SW_SHOW, ewWaitUntilTerminated, ExitCode) or (ExitCode <> 0) then
    SuppressibleMsgBox('The CCG cards are installed, but the bots could not be added to the Solo list.' + #13#10 +
      'AquamarineBot\Logs\helper.txt in the MDPro4 folder has the reason.', mbError, MB_OK, IDOK);
end;
