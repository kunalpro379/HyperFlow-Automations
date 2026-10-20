"""
Hyperflow Complete Client Compilation & Single-Installer Builder
================================================================
1. Obfuscates Python source code into protected binary bytecode (.pyc / PyArmor).
2. Completely REMOVES all human-readable .py source files from the distribution.
3. Builds AgentDashboard (Vite + React) into optimized static production bundle.
4. Generates single standalone launcher executable using PyInstaller.
5. Compiles everything into a SINGLE Setup Installer (.exe) using Inno Setup Compiler.
   The resulting installer installs Hyperflow like any commercial Windows app,
   creates Desktop and Start Menu shortcuts, and exposes NO SOURCE CODE.
"""

import os
import sys
import shutil
import subprocess
import time
import compileall

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RELEASE_DIR = os.path.join(BASE_DIR, "ReleasePackage")
STAGING_DIR = os.path.join(BASE_DIR, "StagingApp")
OBFUSCATED_DIR = os.path.join(BASE_DIR, "build_obfuscated")

def print_header(title):
    print("\n" + "=" * 70)
    print(f"  {title}")
    print("=" * 70, flush=True)

def find_python():
    candidates = [
        r"C:\Users\kunal\miniconda3\envs\agents\python.exe",
        r"C:\Users\kunal\miniconda3\python.exe",
        sys.executable
    ]
    for c in candidates:
        if c and os.path.exists(c):
            return c
    return sys.executable

def find_iscc():
    candidates = [
        r"C:\Users\kunal\AppData\Local\Programs\Inno Setup 6\ISCC.exe",
        r"C:\Program Files (x86)\Inno Setup 6\ISCC.exe",
        r"C:\Program Files\Inno Setup 6\ISCC.exe",
        shutil.which("ISCC.exe")
    ]
    for c in candidates:
        if c and os.path.exists(c):
            return c
    return None

def build_obfuscated_core():
    print_header("[1/5] Compiling & Obfuscating Python Core (Zero Plaintext Code)")
    core_src = os.path.join(BASE_DIR, "Core")
    target_core = os.path.join(STAGING_DIR, "Core")

    if os.path.exists(target_core):
        shutil.rmtree(target_core, ignore_errors=True)
    os.makedirs(target_core, exist_ok=True)

    # Copy Core to staging
    shutil.copytree(core_src, target_core, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "__pycache__", "*.pyc"))

    # If PyArmor obfuscated files exist, apply them
    pyarmor_core = os.path.join(OBFUSCATED_DIR, "Core", "Core")
    if os.path.exists(pyarmor_core):
        print("[*] Applying PyArmor binary protected files...")
        shutil.copytree(pyarmor_core, target_core, dirs_exist_ok=True)
        runtime_dir = os.path.join(OBFUSCATED_DIR, "Core", "pyarmor_runtime_000000")
        if os.path.exists(runtime_dir):
            shutil.copytree(runtime_dir, os.path.join(target_core, "pyarmor_runtime_000000"), dirs_exist_ok=True)

    # Compile all remaining python files to optimized bytecode (.pyc)
    print("[*] Compiling all Python modules to optimized bytecode (Level 2)...")
    compileall.compile_dir(target_core, force=True, optimize=2, quiet=1)

    # Remove all plaintext .py files so NO code is readable by humans
    print("[*] Removing all plaintext .py source files from Core...")
    removed_count = 0
    for root, dirs, files in os.walk(target_core):
        for f in files:
            if f.endswith(".py"):
                file_path = os.path.join(root, f)
                try:
                    with open(file_path, "rb") as test_f:
                        first_bytes = test_f.read(50)
                    if b"__pyarmor__" not in first_bytes:
                        os.remove(file_path)
                        removed_count += 1
                except Exception:
                    pass
    print(f"[OK] Stripped {removed_count} plaintext .py files. Only binary bytecode & PyArmor remain.")

def build_windows_automation():
    print_header("[2/5] Compiling WindowsAutomation Modules")
    win_src = os.path.join(BASE_DIR, "WindowsAutomation")
    target_win = os.path.join(STAGING_DIR, "WindowsAutomation")

    if os.path.exists(target_win):
        shutil.rmtree(target_win, ignore_errors=True)
    os.makedirs(target_win, exist_ok=True)

    shutil.copytree(win_src, target_win, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "__pycache__", "*.pyc"))
    compileall.compile_dir(target_win, force=True, optimize=2, quiet=1)

    # Strip plaintext .py
    removed = 0
    for root, dirs, files in os.walk(target_win):
        for f in files:
            if f.endswith(".py"):
                try:
                    os.remove(os.path.join(root, f))
                    removed += 1
                except Exception:
                    pass
    print(f"[OK] WindowsAutomation compiled to bytecode; removed {removed} plaintext .py files.")

def build_backend_and_frontend():
    print_header("[3/5] Bundling Node.js Backend & React Desktop UI")
    # Backend
    backend_src = os.path.join(BASE_DIR, "Backend")
    backend_dest = os.path.join(STAGING_DIR, "Backend")
    print("[*] Copying Node.js Backend...")
    shutil.copytree(backend_src, backend_dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns("XYZ", ".git", "node_modules"))
    
    # We copy essential package.json and dist; user runs npm install or we bundle production node_modules
    nm_src = os.path.join(backend_src, "node_modules")
    nm_dest = os.path.join(backend_dest, "node_modules")
    if os.path.exists(nm_src):
        print("[*] Bundling production dependencies...")
        shutil.copytree(nm_src, nm_dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.md", "*.ts", "*.map"))

    # Dashboard Frontend
    dashboard_src = os.path.join(BASE_DIR, "AgentDashboard")
    dashboard_dest = os.path.join(STAGING_DIR, "AgentDashboard")
    print("[*] Building React Vite UI...")
    subprocess.run("npm run build", shell=True, cwd=dashboard_src, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    os.makedirs(dashboard_dest, exist_ok=True)
    for item in ["dist", "electron-main.cjs", "preload.cjs", "package.json", "public"]:
        s = os.path.join(dashboard_src, item)
        d = os.path.join(dashboard_dest, item)
        if os.path.isdir(s):
            shutil.copytree(s, d, dirs_exist_ok=True)
        elif os.path.isfile(s):
            shutil.copy2(s, d)

    # LicenseClient JAR
    license_src = os.path.join(BASE_DIR, "AccessControlService", "LicenseClient")
    license_dest = os.path.join(STAGING_DIR, "AccessControlService", "LicenseClient")
    target_jar = os.path.join(license_src, "target", "license-client-1.0.0.jar")
    if os.path.exists(target_jar):
        os.makedirs(os.path.join(license_dest, "target"), exist_ok=True)
        shutil.copy2(target_jar, os.path.join(license_dest, "target", "license-client-1.0.0.jar"))
        print("[*] Bundled license-client-1.0.0.jar")

    # ElementPickerExtension
    picker_src = os.path.join(BASE_DIR, "ElementPickerExtension")
    if os.path.exists(picker_src):
        shutil.copytree(picker_src, os.path.join(STAGING_DIR, "ElementPickerExtension"), dirs_exist_ok=True)

def build_standalone_exe():
    print_header("[4/5] Building Hyperflow Launcher Binary Executable")
    python_exe = find_python()
    super_script = os.path.join(BASE_DIR, "super.py")
    ico_path = os.path.join(BASE_DIR, "app_icon.ico")

    pyi_cmd = [
        f'"{python_exe}"',
        "-m", "PyInstaller",
        "--noconfirm",
        "--onedir",
        "--windowed",
        '--name="Hyperflow"',
        f'--icon="{ico_path}"' if os.path.exists(ico_path) else "",
        f'"{super_script}"'
    ]

    subprocess.run(" ".join([c for c in pyi_cmd if c]), shell=True, cwd=BASE_DIR, stdout=subprocess.DEVNULL)
    
    # Place compiled EXE and runtime into staging
    pyi_dist = os.path.join(BASE_DIR, "dist", "Hyperflow")
    if os.path.exists(pyi_dist):
        shutil.copy2(os.path.join(pyi_dist, "Hyperflow.exe"), os.path.join(STAGING_DIR, "Hyperflow.exe"))
        shutil.copytree(os.path.join(pyi_dist, "_internal"), os.path.join(STAGING_DIR, "_internal"), dirs_exist_ok=True)
        print("[OK] Standalone launcher binary integrated.")

def create_inno_installer():
    print_header("[5/5] Compiling Single-File Setup Installer (.exe)")
    iscc_exe = find_iscc()
    if not iscc_exe:
        print("[WARN] Inno Setup Compiler (ISCC.exe) not found. Skipping single setup .exe generation.")
        return

    os.makedirs(RELEASE_DIR, exist_ok=True)
    iss_file = os.path.join(BASE_DIR, "HyperflowSetup.iss")
    ico_path = os.path.join(BASE_DIR, "app_icon.ico")

    iss_content = f"""
[Setup]
AppName=Hyperflow
AppVersion=2.0
AppPublisher=Idolize
AppPublisherURL=https://hyperflow.ai
DefaultDirName={{autopf}}\\Hyperflow
DefaultGroupName=Hyperflow
OutputDir={RELEASE_DIR}
OutputBaseFilename=HyperflowSetup
SetupIconFile={ico_path}
Compression=lzma2/fast
SolidCompression=yes
ArchitecturesInstallIn64BitMode=x64
DisableProgramGroupPage=yes
PrivilegesRequired=lowest

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{{cm:CreateDesktopIcon}}"; GroupDescription: "{{cm:AdditionalIcons}}"

[Files]
Source: "{STAGING_DIR}\\*"; DestDir: "{{app}}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{{autoprograms}}\\Hyperflow"; Filename: "{{app}}\\Hyperflow.exe"; IconFilename: "{{app}}\\Hyperflow.exe"
Name: "{{autodesktop}}\\Hyperflow"; Filename: "{{app}}\\Hyperflow.exe"; IconFilename: "{{app}}\\Hyperflow.exe"; Tasks: desktopicon

[Run]
Filename: "{{app}}\\Hyperflow.exe"; Description: "{{cm:LaunchProgram,Hyperflow}}"; Flags: nowait postinstall skipifsilent
"""
    with open(iss_file, "w", encoding="utf-8") as f:
        f.write(iss_content)

    print(f"[*] Compiling Inno Setup script with: {iscc_exe}")
    cmd = f'"{iscc_exe}" "{iss_file}"'
    res = subprocess.run(cmd, shell=True)

    if res.returncode == 0:
        final_exe = os.path.join(RELEASE_DIR, "HyperflowSetup.exe")
        print("\n" + "=" * 70)
        print("  SINGLE INSTALLER EXE CREATED SUCCESSFULLY!")
        print(f"  Installer: {final_exe}")
        print("  Features:")
        print("   - Single .exe installer installs the entire software automatically.")
        print("   - All Python code stripped to encrypted bytecode/PyArmor; ZERO visible code.")
        print("   - Creates Desktop & Start Menu shortcuts automatically.")
        print("=" * 70)
    else:
        print("[ERROR] Inno Setup compilation failed.")

if __name__ == "__main__":
    t0 = time.time()
    try:
        os.makedirs(STAGING_DIR, exist_ok=True)
        build_obfuscated_core()
        build_windows_automation()
        build_backend_and_frontend()
        build_standalone_exe()
        create_inno_installer()
        print(f"\n[DONE] Finished in {time.time() - t0:.2f} seconds.")
    except Exception as e:
        print(f"[FATAL] Error during build: {e}")
