"""
Action Registry
Central catalog and execution router for all categorized browser automation actions.
"""
from typing import Dict, Any, List, Optional, Type
import logging
from .base import BaseBrowserAction

# Import actions from all category folders
from .navigation import (
    NavigateAction, ReloadAction, GoBackAction, GoForwardAction,
    NewTabAction, CloseTabAction, SwitchTabAction
)
from .mouse import (
    ClickAction, DoubleClickAction, RightClickAction, HoverAction,
    MouseDownAction, MouseUpAction, MouseMoveAction, DragDropAction
)
from .keyboard import (
    FillAction, TypeSlowlyAction, ClearFillAction, PressKeyAction,
    KeyCombinationAction, FocusAction
)
from .selection import (
    DropdownAction, CheckAction, RadioAction, FileUploadAction, SliderAction
)
from .extraction import (
    ExtractTextAction, ExtractHtmlAction, ExtractTableAction,
    ExtractListAction, ExtractLinksAction, GetAttributeAction,
    GetAllAttributesAction, PageInfoAction
)
from .waiting import (
    WaitAction, WaitForTextAction, WaitForUrlAction, WaitForLoadAction,
    WaitForNetworkAction, ElementExistsAction, CountElementsAction
)
from .scrolling import (
    ScrollAction, ScrollToAction, InfiniteScrollAction
)
from .dialogs import (
    HandleDialogAction, AlertAcceptAction, AlertDismissAction
)
from .cookies_storage import (
    CookiesAction, SetCookieAction, ClearCookiesAction,
    LocalStorageAction, SessionStorageAction
)
from .network import (
    InterceptRequestAction, MockResponseAction
)
from .media import (
    ScreenshotAction, PdfAction
)
from .custom import (
    ExecuteJsAction, HighlightAction, SubmitFormAction,
    SetViewportAction, EmulateDeviceAction, SwitchFrameAction,
    CloseSessionAction, RecordCodeGenAction
)

from .frames import (
    SwitchToFrameByIndexAction, SwitchToFrameByNameAction,
    SwitchToFrameBySelectorAction, SwitchToMainFrameAction, GetFrameCountAction
)
from .assertions import (
    AssertTextAction, AssertVisibleAction, AssertHiddenAction,
    AssertEnabledAction, AssertCheckedAction, AssertAttributeAction,
    AssertCountAction, AssertUrlAction, AssertTitleAction
)
from .touch import (
    TapAction, SwipeAction, PinchAction, LongPressAction, TouchScrollAction
)
from .clipboard import (
    CopyToClipboardAction, PasteFromClipboardAction,
    GetClipboardAction, ClearClipboardAction
)
from .console import (
    GetConsoleLogsAction, ClearConsoleAction,
    InjectConsoleListenerAction, EvaluateExpressionAction
)
from .downloads import (
    WaitForDownloadAction, SetDownloadDirAction, GetDownloadsAction
)
from .accessibility import (
    GetAriaLabelAction, GetRoleAction, CheckFocusableAction,
    GetAccessibleNameAction, GetTabIndexAction, GetAllAriaAttributesAction
)

logger = logging.getLogger("BrowserAutomation.ActionRegistry")


class ActionRegistry:
    """
    Main registry storing and dispatching browser automation actions.
    """
    _actions: Dict[str, BaseBrowserAction] = {}
    _aliases: Dict[str, str] = {}

    @classmethod
    def register(cls, action_instance: BaseBrowserAction, aliases: Optional[List[str]] = None):
        cls._actions[action_instance.action_type] = action_instance
        if aliases:
            for alias in aliases:
                cls._aliases[alias] = action_instance.action_type

    @classmethod
    def get_action(cls, action_type: str) -> Optional[BaseBrowserAction]:
        # Direct match
        if action_type in cls._actions:
            return cls._actions[action_type]
        # Alias match
        target_type = cls._aliases.get(action_type)
        if target_type and target_type in cls._actions:
            return cls._actions[target_type]
        return None

    @classmethod
    def get_all_action_types(cls) -> List[str]:
        return sorted(list(set(list(cls._actions.keys()) + list(cls._aliases.keys()))))

    # Alias for convenience
    get_supported_types = get_all_action_types

    @classmethod
    def get_catalog_metadata(cls) -> List[Dict[str, Any]]:
        """Returns catalog of all registered actions grouped by category."""
        categories: Dict[str, List[Dict[str, Any]]] = {}
        for act in cls._actions.values():
            meta = act.get_metadata()
            cat = meta["category"]
            if cat not in categories:
                categories[cat] = []
            categories[cat].append(meta)

        return [{"category": cat, "items": items} for cat, items in categories.items()]


# ── Register all actions with aliases ──────────────────────────────────────────

_ACTION_INSTANCES = [
    # Navigation
    (NavigateAction(), ["navigate", "browser_goto"]),
    (ReloadAction(), ["reload", "browser_refresh"]),
    (GoBackAction(), ["go_back", "browser_back"]),
    (GoForwardAction(), ["go_forward", "browser_forward"]),
    (NewTabAction(), ["new_tab", "browser_open_tab"]),
    (CloseTabAction(), ["close_tab"]),
    (SwitchTabAction(), ["switch_tab"]),

    # Mouse
    (ClickAction(), ["click"]),
    (DoubleClickAction(), ["double_click"]),
    (RightClickAction(), ["right_click"]),
    (HoverAction(), ["hover"]),
    (MouseDownAction(), ["mouse_down"]),
    (MouseUpAction(), ["mouse_up"]),
    (MouseMoveAction(), ["mouse_move"]),
    (DragDropAction(), ["browser_drag", "drag_drop"]),

    # Keyboard
    (FillAction(), ["fill", "type"]),
    (TypeSlowlyAction(), ["type_slowly"]),
    (ClearFillAction(), ["clear_fill", "browser_clear_and_fill"]),
    (PressKeyAction(), ["browser_press_key", "press"]),
    (KeyCombinationAction(), ["key_combination", "hotkey"]),
    (FocusAction(), ["focus"]),

    # Selection
    (DropdownAction(), ["dropdown", "select_option"]),
    (CheckAction(), ["check", "uncheck"]),
    (RadioAction(), ["radio", "select_radio"]),
    (FileUploadAction(), ["file_upload", "upload"]),
    (SliderAction(), ["slider", "range_slider"]),

    # Extraction
    (ExtractTextAction(), ["browser_get_text", "get_text", "extract_text"]),
    (ExtractHtmlAction(), ["browser_get_html", "get_html", "extract_html"]),
    (ExtractTableAction(), ["extract_table", "get_table"]),
    (ExtractListAction(), ["extract_list", "get_list"]),
    (ExtractLinksAction(), ["extract_links", "get_links"]),
    (GetAttributeAction(), ["get_attribute"]),
    (GetAllAttributesAction(), ["get_all_attributes"]),
    (PageInfoAction(), ["browser_get_title", "browser_get_url", "page_info"]),

    # Waiting
    (WaitAction(), ["browser_wait_element", "wait", "sleep"]),
    (WaitForTextAction(), ["wait_for_text"]),
    (WaitForUrlAction(), ["wait_for_url"]),
    (WaitForLoadAction(), ["wait_for_load"]),
    (WaitForNetworkAction(), ["browser_wait_for_response", "wait_network"]),
    (ElementExistsAction(), ["element_exists", "is_element_present"]),
    (CountElementsAction(), ["count_elements"]),

    # Scrolling
    (ScrollAction(), ["scroll"]),
    (ScrollToAction(), ["scroll_to", "scroll_into_view"]),
    (InfiniteScrollAction(), ["infinite_scroll"]),

    # Dialogs
    (HandleDialogAction(), ["browser_alert", "handle_dialog"]),
    (AlertAcceptAction(), ["alert_accept"]),
    (AlertDismissAction(), ["alert_dismiss"]),

    # Storage
    (CookiesAction(), ["browser_cookies", "get_cookies"]),
    (SetCookieAction(), ["set_cookie"]),
    (ClearCookiesAction(), ["clear_cookies"]),
    (LocalStorageAction(), ["browser_local_storage_set", "browser_local_storage_clear", "local_storage"]),
    (SessionStorageAction(), ["session_storage"]),

    # Network
    (InterceptRequestAction(), ["intercept_request"]),
    (MockResponseAction(), ["mock_response"]),

    # Media
    (ScreenshotAction(), ["screenshot", "capture_screenshot"]),
    (PdfAction(), ["pdf", "export_pdf", "save_pdf"]),

    # Custom
    (ExecuteJsAction(), ["browser_eval", "eval_js", "execute_js"]),
    (HighlightAction(), ["highlight"]),
    (SubmitFormAction(), ["submit_form"]),
    (SetViewportAction(), ["set_viewport"]),
    (EmulateDeviceAction(), ["emulate_device"]),
    (SwitchFrameAction(), ["switch_frame", "iframe"]),
    (CloseSessionAction(), ["close_session"]),
    (RecordCodeGenAction(), ["record_codegen"]),

    # Frames
    (SwitchToFrameByIndexAction(), ["switch_to_frame_index", "frame_by_index"]),
    (SwitchToFrameByNameAction(), ["switch_to_frame_name", "frame_by_name"]),
    (SwitchToFrameBySelectorAction(), ["switch_to_frame_selector", "frame_by_selector"]),
    (SwitchToMainFrameAction(), ["switch_to_main_frame", "main_frame"]),
    (GetFrameCountAction(), ["get_frame_count", "frame_count"]),

    # Assertions
    (AssertTextAction(), ["assert_text", "expect_text"]),
    (AssertVisibleAction(), ["assert_visible", "expect_visible"]),
    (AssertHiddenAction(), ["assert_hidden", "expect_hidden"]),
    (AssertEnabledAction(), ["assert_enabled", "expect_enabled"]),
    (AssertCheckedAction(), ["assert_checked", "expect_checked"]),
    (AssertAttributeAction(), ["assert_attribute", "expect_attribute"]),
    (AssertCountAction(), ["assert_count", "expect_count"]),
    (AssertUrlAction(), ["assert_url", "expect_url"]),
    (AssertTitleAction(), ["assert_title", "expect_title"]),

    # Touch / Mobile
    (TapAction(), ["tap", "touch_tap"]),
    (SwipeAction(), ["swipe", "touch_swipe"]),
    (PinchAction(), ["pinch", "touch_pinch"]),
    (LongPressAction(), ["long_press", "touch_long_press"]),
    (TouchScrollAction(), ["touch_scroll"]),

    # Clipboard
    (CopyToClipboardAction(), ["copy_to_clipboard", "clipboard_copy"]),
    (PasteFromClipboardAction(), ["paste_from_clipboard", "clipboard_paste"]),
    (GetClipboardAction(), ["get_clipboard", "clipboard_get"]),
    (ClearClipboardAction(), ["clear_clipboard", "clipboard_clear"]),

    # Console
    (GetConsoleLogsAction(), ["get_console_logs", "console_logs"]),
    (ClearConsoleAction(), ["clear_console", "console_clear"]),
    (InjectConsoleListenerAction(), ["inject_console_listener", "console_listen"]),
    (EvaluateExpressionAction(), ["evaluate_expression", "eval_expr"]),

    # Downloads
    (WaitForDownloadAction(), ["wait_for_download", "download_wait"]),
    (SetDownloadDirAction(), ["set_download_dir", "download_dir"]),
    (GetDownloadsAction(), ["get_downloads", "download_list"]),

    # Accessibility
    (GetAriaLabelAction(), ["get_aria_label", "aria_label"]),
    (GetRoleAction(), ["get_role", "aria_role"]),
    (CheckFocusableAction(), ["check_focusable", "is_focusable"]),
    (GetAccessibleNameAction(), ["get_accessible_name", "accessible_name"]),
    (GetTabIndexAction(), ["get_tab_index", "tab_index"]),
    (GetAllAriaAttributesAction(), ["get_all_aria_attributes", "aria_attributes"]),

]

for inst, aliases in _ACTION_INSTANCES:
    ActionRegistry.register(inst, aliases)
