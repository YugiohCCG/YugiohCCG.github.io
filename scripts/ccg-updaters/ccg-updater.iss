#ifndef Client
#define Client "mdpro4"
#endif
#if Client == "mdpro4"
#define Game "MDPro4"
#define DefaultFolder "D:\MDPro4"
#else
#define Game "YGO Omega"
#define DefaultFolder "{commonpf32}\YGO Omega"
#endif

[Setup]
AppId=CCG_{#Client}_Updater
AppName=CCG Updater for {#Game}
AppVersion=1.0.0
DefaultDirName={#DefaultFolder}
AppendDefaultDirName=no
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
Uninstallable=no
CreateAppDir=no
OutputDir=..\..\outputs
OutputBaseFilename=CCG_{#Client}_Updater
WizardStyle=modern
CloseApplications=no

[Messages]
SelectDirLabel3=Select the existing {#Game} folder. Close the game before continuing.

[Files]
Source: "update.ps1"; Flags: dontcopy

[Code]
function PrepareToInstall(var NeedsRestart: Boolean): string;
var
  ExitCode: Integer;
  CommandLine: string;
begin
  Result := '';
  ExtractTemporaryFile('update.ps1');
  CommandLine := '-NoProfile -ExecutionPolicy Bypass -File ' +
    AddQuotes(ExpandConstant('{tmp}\update.ps1')) + ' -Client {#Client} -GameFolder ' +
    AddQuotes(RemoveBackslashUnlessRoot(ExpandConstant('{app}')));
  if not Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), CommandLine,
    '', SW_SHOW, ewWaitUntilTerminated, ExitCode) then
    Result := 'Windows PowerShell could not be started.'
  else if ExitCode <> 0 then
    Result := 'The update could not complete. Check the selected folder, close the game, and retry.';
end;
