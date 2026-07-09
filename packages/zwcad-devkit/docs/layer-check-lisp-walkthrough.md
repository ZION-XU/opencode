# Build a ZWCAD LISP Plugin Step by Step

This walkthrough uses the MVP desktop flow to create a simple LISP plugin.

## Goal

Create a command named `ZWLAYERCHECK` that can be loaded into ZWCAD 2026.

## Steps

1. Open the desktop app and go to `/zwcad`.
2. Click `Detect`.
3. Confirm `ZWCAD 2026` is detected.
4. Set:
   - Version: `2026`
   - Interface: `LISP`
   - Project Name: `LayerCheck`
   - CAD Command: `ZWLAYERCHECK`
5. Click `Create`.
6. Open the generated project folder.
7. Edit `LayerCheck.lsp`.

The generated file starts with:

```lisp
(defun c:ZWLAYERCHECK (/)
  (princ "\nZWLAYERCHECK loaded. Replace this body with your CAD workflow.")
  (princ)
)
```

Replace the body with real checks. For example:

```lisp
(defun c:ZWLAYERCHECK (/ layers)
  (setq layers (tblnext "LAYER" T))
  (princ "\nLayer check started.")
  (while layers
    (princ (strcat "\nLayer: " (cdr (assoc 2 layers))))
    (setq layers (tblnext "LAYER"))
  )
  (princ "\nLayer check finished.")
  (princ)
)
```

8. Return to the ZWCAD DevKit page.
9. Click `Load Plan`.
10. Copy the generated load expression into the ZWCAD command line:

```lisp
(load "...\LayerCheck.lsp")
```

11. Run the command in ZWCAD:

```text
ZWLAYERCHECK
```

12. When it works, click `Package`.

## Faster Desktop Test

After `Create`, click `Launch Test`.

The desktop app creates a temporary ZWCAD script:

```text
.zwcad-devkit\load-test.scr
```

For LISP projects, the script loads the generated `.lsp` file and runs the command. ZWCAD starts with:

```text
ZWCAD.exe /b load-test.scr
```

If ZWCAD opens and the command prints output in the command line, the MVP flow is working.

The package output contains:

- `zwcad-plugin.json`
- `install.ps1`
- `payload/`

This is the first end-to-end MVP flow. The next step is to automate the actual ZWCAD loading command and capture command-line logs.
