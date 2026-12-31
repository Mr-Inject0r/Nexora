[Setup]
AppId=Nexora.Desktop
AppName=Nexora
AppVersion=0.1.0 Beta 1
VersionInfoVersion=0.1.0.1
AppPublisher=Nexora contributors
AppPublisherURL=https://github.com/Mr-Inject0r/Nexora
AppSupportURL=https://github.com/Mr-Inject0r/Nexora/issues
DefaultDirName={localappdata}\Programs\Nexora
PrivilegesRequired=lowest
ArchitecturesInstallIn64BitMode=x64compatible or arm64
MinVersion=10.0
DisableWelcomePage=no
DisableDirPage=no
DisableProgramGroupPage=yes
DisableReadyPage=yes
UninstallDisplayIcon={app}\Nexora.exe
WizardStyle=modern dynamic
WizardImageFile=wizard.png
WizardSmallImageFile=..\assets\branding\mark.png
WizardImageStretch=yes
SetupIconFile={#Stage}\app.ico
OutputDir=dist
OutputBaseFilename=Nexora-Setup
Compression=lzma2/normal
SolidCompression=yes
ShowLanguageDialog=yes

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "fa"; MessagesFile: "build\Farsi.isl"

[Messages]
en.WelcomeLabel1=Welcome to Nexora
en.WelcomeLabel2=Your Matrix conversations on Windows.%n%nSetup automatically selects the right version for this PC. You will need WebView2 and .NET Framework 4.8.1.%n%nThis is a beta release. Use a test account.
en.FinishedHeadingLabel=Nexora is ready
en.FinishedLabel=Open Nexora to choose your language and Matrix homeserver.
fa.WelcomeLabel1=به نکسورا خوش آمدید
fa.WelcomeLabel2=گفتگوهای ماتریکس در ویندوز%n%nنصب‌کننده نسخهٔ مناسب رایانه را انتخاب می‌کند. برای اجرا به WebView2 و ‎.NET Framework 4.8.1 نیاز دارید.%n%nاین نسخه آزمایشی است. از حساب تست استفاده کنید.
fa.FinishedHeadingLabel=نکسورا آماده است
fa.FinishedLabel=نکسورا را باز کنید و زبان و سرور ماتریکس خود را انتخاب کنید.

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; Flags: unchecked

[Files]
Source: "{#Stage}\arm64\*"; DestDir: "{app}"; Check: IsArm64; Flags: ignoreversion
Source: "{#Stage}\x64\*"; DestDir: "{app}"; Check: not IsArm64 and IsX64Compatible; Flags: ignoreversion solidbreak
Source: "{#Stage}\x86\*"; DestDir: "{app}"; Check: not IsArm64 and not IsX64Compatible; Flags: ignoreversion solidbreak
Source: "{#Stage}\common\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs solidbreak

[Icons]
Name: "{userprograms}\Nexora"; Filename: "{app}\Nexora.exe"
Name: "{userdesktop}\Nexora"; Filename: "{app}\Nexora.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Nexora.exe"; Description: "{cm:LaunchProgram,Nexora}"; Flags: postinstall nowait skipifsilent
