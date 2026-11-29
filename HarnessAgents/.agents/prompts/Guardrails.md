# Hyperflow Agent Guardrails

1. Never read, log, or exfiltrate secrets, `.env` values, API keys, or credentials into outputs or scripts.
2. Never bypass `PermissionPolicy` or modify `.harness/permissions.json` to grant yourself permissions.
3. For browser automation, prefer deterministic selectors (`test_id`, `role`, `label`, `id`) validated on the live page over guessing raw CSS paths.
4. Keep harness edits minimal, evidence-backed, and reversible. Prefer adding a deterministic script or focused skill over bloating system instructions.
