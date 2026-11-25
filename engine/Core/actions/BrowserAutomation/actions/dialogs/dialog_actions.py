"""
Browser Dialog & Alert Actions
"""
from ..base import BaseBrowserAction
from typing import Dict, Any


class HandleDialogAction(BaseBrowserAction):
    action_type = "browser_handle_dialog"
    category = "Dialogs"
    description = "Registers listener to accept, dismiss, or respond to alert/confirm/prompt dialogs."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        dialog_action = data.get("action", "accept").lower()
        prompt_text = data.get("promptText") or data.get("value") or ""

        async def _dialog_handler(dialog):
            if prompt_text:
                await dialog.accept(prompt_text)
            elif dialog_action == "dismiss":
                await dialog.dismiss()
            else:
                await dialog.accept()

        page.once("dialog", lambda d: page.context.create_task(_dialog_handler(d)) if hasattr(page.context, 'create_task') else _dialog_handler(d))
        return {"dialog_handler_registered": True, "action": dialog_action, "prompt_text": prompt_text}


class AlertAcceptAction(BaseBrowserAction):
    action_type = "browser_alert_accept"
    category = "Dialogs"
    description = "Pre-configures the next alert or confirmation popup to be accepted automatically."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        page.once("dialog", lambda dialog: dialog.accept())
        return {"alert_accept_armed": True}


class AlertDismissAction(BaseBrowserAction):
    action_type = "browser_alert_dismiss"
    category = "Dialogs"
    description = "Pre-configures the next alert or confirmation popup to be dismissed automatically."

    async def execute(self, page, data: Dict[str, Any]) -> Dict[str, Any]:
        page.once("dialog", lambda dialog: dialog.dismiss())
        return {"alert_dismiss_armed": True}
