---
name: cpp-build
description: Detect a C++ toolchain, build a CMake-based C++ project, and report clear blockers when no compiler or CMake is available.
---

# C++ Build Skill

Use this skill when a task requires building a C++ project (for example, the VPN in `VPN/`) and the environment may lack a C++ compiler or CMake.

## When to trigger

- The user asks to build a C++ project.
- Build commands such as `cmake ..` or `cmake --build .` are needed.
- A previous build attempt failed because `cmake`, `g++`, `gcc`, `clang++`, `cl`, `make`, or `ninja` was not found.

## Procedure

### Step 1: Detect the toolchain

Check for each tool on PATH. Do not guess file contents or assume a compiler is present; run the check and record the result:

- `cmake --version`
- `g++ --version` or `gcc --version`
- `clang++ --version`
- `cl` (MSVC)
- `make --version` or `ninja --version`

Record which tools are present and which are absent.

### Step 2: If no C++ toolchain is available

Stop. Do not invent a compiler, fake build output, or proceed past the blocker. Report exactly:

- Every tool checked and whether it was found.
- That the build cannot proceed without a C++ compiler and CMake.
- Windows installation options:
  1. MSVC — Visual Studio Build Tools (visualstudio.microsoft.com) — includes `cl.exe` and CMake.
  2. MinGW-w64 — `g++` + `make` (mingw-w64.org).
  3. LLVM/Clang — `clang++` (llvm.org).
- Whether internet access is unavailable, since package managers (choco, winget) and direct downloads may fail.

### Step 3: If a toolchain is available

From the project root:

```bash
cd VPN
mkdir build && cd build
cmake ..
cmake --build .
```

On Windows this produces `vpn.exe`.

### Step 4: Verify and test

- Confirm the build artifact exists (`vpn` or `vpn.exe`).
- Run the server in one terminal: `vpn server [port] [secret]`
- Run the client in another: `vpn client <ip> [port] [secret]`
- If the build fails, capture the error and do not declare the task done.

## Rules

- Never claim the build succeeded without running the compiler.
- Never download or install tools without the user's explicit instruction.
- Never put secrets or credentials in build scripts.
- Keep this skill focused on detection, build, and blocker reporting only.
