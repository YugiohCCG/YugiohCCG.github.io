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
AppVersion=1.1.0
DefaultDirName={#DefaultFolder}
AppendDefaultDirName=no
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
Uninstallable=no
CreateAppDir=yes
OutputDir=..\..\outputs
OutputBaseFilename=CCG_{#Client}_Updater_1.1.0
WizardStyle=modern
CloseApplications=no

[Messages]
SelectDirLabel3=Select the existing {#Game} folder. Close the game before continuing.

#if Client == "mdpro4"
[Tasks]
Name: "bots"; Description: "Add the nine CCG bots to Solo mode. Your MDPro4 shortcuts will also start the bots' helper, or you get a new desktop shortcut if you have none."
#endif

[Files]
Source: "update.ps1"; Flags: dontcopy

[Code]
#if Client == "mdpro4"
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
#endif

function PrepareToInstall(var NeedsRestart: Boolean): string;
var
  ExitCode: Integer;
  CommandLine, ErrorLog: string;
  ErrorText: AnsiString;
begin
  Result := '';
  ExtractTemporaryFile('update.ps1');
  ErrorLog := ExpandConstant('{tmp}\update-error.txt');
  CommandLine := '-NoProfile -ExecutionPolicy Bypass -File ' +
    AddQuotes(ExpandConstant('{tmp}\update.ps1')) + ' -Client {#Client} -GameFolder ' +
    AddQuotes(RemoveBackslashUnlessRoot(ExpandConstant('{app}'))) + ' -ErrorLog ' + AddQuotes(ErrorLog);
#if Client == "mdpro4"
  if WizardIsTaskSelected('bots') then
    CommandLine := CommandLine + ' -Bots';
#endif
  if not Exec(ExpandConstant('{sys}\WindowsPowerShell\v1.0\powershell.exe'), CommandLine,
    '', SW_SHOW, ewWaitUntilTerminated, ExitCode) then
    Result := 'Windows PowerShell could not be started.'
  else if ExitCode <> 0 then
  begin
    if LoadStringFromFile(ErrorLog, ErrorText) then
      Result := UTF8Decode(ErrorText)
    else
      Result := 'The update could not complete. Check the selected folder, close the game, and retry.';
  end;
end;
