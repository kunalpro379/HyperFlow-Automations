
[Setup]
AppName=Hyperflow
AppVersion=2.0
AppPublisher=Idolize
AppPublisherURL=https://hyperflow.ai
DefaultDirName={autopf}\Hyperflow
DefaultGroupName=Hyperflow
OutputDir=C:\Users\kunal\Downloads\Hyperflow 1\Hyperflow\WorkflowEngine\ReleasePackage
OutputBaseFilename=HyperflowSetup
SetupIconFile=C:\Users\kunal\Downloads\Hyperflow 1\Hyperflow\WorkflowEngine\app_icon.ico
Compression=lzma2/fast
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64
DisableProgramGroupPage=yes
PrivilegesRequired=lowest

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "C:\Users\kunal\Downloads\Hyperflow 1\Hyperflow\WorkflowEngine\StagingApp\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\Hyperflow"; Filename: "{app}\Hyperflow.exe"; IconFilename: "{app}\Hyperflow.exe"
Name: "{autodesktop}\Hyperflow"; Filename: "{app}\Hyperflow.exe"; IconFilename: "{app}\Hyperflow.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Hyperflow.exe"; Description: "{cm:LaunchProgram,Hyperflow}"; Flags: nowait postinstall skipifsilent
