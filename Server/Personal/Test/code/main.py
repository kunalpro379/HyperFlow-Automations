from pywinauto import Application

app = Application(backend="uia").start("notepad.exe")

window = app.window(title_re=".*Notepad.*")
window.Edit.type_keys("Hello Windows!")
