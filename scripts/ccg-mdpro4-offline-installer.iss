; Offline MDPro4 installer. Build it with Inno Setup 6 and
; /DPayload=<folder made by package_mdpro4_install.py>.
#define AppVersion "1.1.0"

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

[Files]
Source: "{#Payload}\Expansions\*.cdb"; DestDir: "{app}\Expansions"; Flags: ignoreversion; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Expansions\*.conf"; DestDir: "{app}\Expansions"; Flags: ignoreversion; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Expansions\script\*.lua"; DestDir: "{app}\Expansions\script"; Flags: ignoreversion; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Expansions\pics\*.jpg"; DestDir: "{app}\Expansions\pics"; Flags: ignoreversion nocompression; BeforeInstall: BackUpExistingFile
Source: "{#Payload}\Picture\Art\*.jpg"; DestDir: "{app}\Picture\Art"; Flags: ignoreversion nocompression; BeforeInstall: BackUpExistingFile

[Run]
Filename: "{app}\MDPro4.exe"; WorkingDir: "{app}"; Description: "Launch MDPro4"; Flags: postinstall nowait unchecked skipifsilent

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

function PrepareToInstall(var NeedsRestart: Boolean): string;
var
  Root, Stamp: string;
  Suffix: Integer;
begin
  Result := '';
  Root := ExpandConstant('{app}');
  if not IsGameDirectory(Root) then
  begin
    Result := 'The selected folder is missing MDPro4.exe or MDPro4_Data.';
    Exit;
  end;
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
