# PDF Studio — React

A responsive, browser-based PDF workspace built with React 18, Vite, JavaScript,
PDF.js and pdf-lib. All document processing happens locally in your browser.
No API key, backend, database or subscription is needed.

## Run on your Windows PC (VS Code)

1. Install Node.js 22 LTS from https://nodejs.org/ if it is not installed.
2. Extract the ZIP, then open the extracted **PDF-Studio-React** folder in VS Code.
3. In Terminal > New Terminal, check that you are in the folder containing package.json.
4. Run:

```powershell
node --version
npm --version
npm install
npm run dev
```

Open the Local URL printed by Vite (normally http://localhost:5173).
Press Ctrl+C in the terminal to stop the dev server. Edit the files in src/ and
Vite will refresh the app automatically. If PowerShell blocks npm.ps1, use
the Command Prompt terminal in VS Code, or use npm.cmd instead of npm.

## What is included

- Import PDF, text selection, word/line replacement, add text, undo/redo, search,
  page navigation, zoom, and export.
- Original-font, size and color detection. If the original font cannot render a
  replacement character, the editor asks you for a matching TTF or OTF file
  rather than silently substituting another font.
- Image to PDF (JPG, PNG, WebP, BMP) with reordering, page size and margin.
- Merge two or more PDFs while retaining the original page content.
- Smart Scan: camera/photo import, contrast enhancement, grayscale, black and
  white, rotate, trim and preview.
- DOCX to PDF conversion, PDF to JPG at selectable DPI, and Split PDF.
- Import the result of PDF-producing tools back into the editor.

## Project structure

```text
PDF-Studio-React/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.mjs
├── netlify.toml
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── EditorToolbar.jsx
│   │   ├── UtilityToolbar.jsx
│   │   ├── EditorWorkspace.jsx
│   │   └── ToolsDialog.jsx
│   ├── lib/
│   │   ├── editor-engine.mjs
│   │   ├── appearance.mjs
│   │   ├── pdfjs-engine.mjs
│   │   ├── pdf-tools.mjs
│   │   ├── extra-tools.mjs
│   │   ├── docx-to-pdf.mjs
│   │   └── zip-utils.mjs
│   └── styles/
│       ├── style.css
│       └── theme.css
├── public/
│   ├── fonts/
│   └── vendor/
└── tests/
```

- Change brand name, header, buttons and layout in src/components.
- Change accent colors, fonts and responsive layout in src/styles/theme.css.
- Change converter options and dialogs in ToolsDialog.jsx.
- Change PDF editing logic in lib/editor-engine.mjs. The editor canvas and its
  overlay are managed by this isolated engine, mounted through a React effect.
  React manages the surrounding UI and conversion dialog state. Keep editor DOM
  IDs consistent with the engine when changing markup.
- Keep public/vendor and its bundled resource directories in place. They contain
  PDF.js, its worker and fonts, PDF-lib, and license files. The UI's DM Sans font
  license is also included.

## Test and build

```powershell
npm test
npm run build
npm run preview
```

The production output is generated in dist/. Use npm install or npm ci to restore
dependencies; node_modules and dist are deliberately not included in the ZIP.

## Push to GitHub

Install Git for Windows from https://git-scm.com/download/win if necessary;
restart VS Code afterwards. Create an empty GitHub repository (without README)
and copy its HTTPS URL. In the project's terminal run:

```powershell
git --version
git init
git add .
git commit -m "Initial React PDF Studio"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

If origin already exists, use git remote -v to check it and
git remote set-url origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
to correct it if necessary. Complete the browser sign-in if Git Credential
Manager prompts you. Do not add credentials or tokens to source code.

For subsequent updates:

```powershell
git add .
git commit -m "Update PDF Studio"
git push
```

## Deploy to Netlify

Import the GitHub repository into Netlify. The included netlify.toml sets the
build command to npm run build, the publish directory to dist, and Node 22.
No environment variables are required. Deploy from the repository root.

## Limitations

PDFs are fixed-position documents, so exact text preservation is not possible
for every PDF. Subset fonts may lack glyphs; use the correct full font when
prompted. Some rotated text, complex backgrounds, scanned pages and unusual
font encodings cannot be directly edited. Edited pages are flattened into
high-resolution images on export; unedited pages retain original PDF content.
Longer replacement text does not automatically reflow surrounding text.

Smart Scan produces image-based PDFs and does not include OCR or automatic
perspective correction. Mobile camera availability is device-dependent.
DOCX conversion supports common formatting, text, tables and inline pictures,
but is not an exact Microsoft Word layout engine and outputs raster pages.
It is a converter, not a full Word document editor.

## Verification

The dependency installation, Vite production build and two automated PDF
processing test suites passed. The production browser preview displayed the
sample PDF, applied a text correction, undid it, and opened/closed the React
Smart Scan dialog. Physical mobile camera and every conversion path were not
end-to-end retested in the React interface.

## Dashboard update

This full project includes the dashboard as the home page, plus seven individual
tool routes (hash routing, so direct URLs and reloads do not require Netlify
redirect configuration):

| Route | Tool |
|---|---|
| #/ | All tools dashboard |
| #/edit-pdf | PDF editor |
| #/image-to-pdf | Image to PDF |
| #/merge-pdf | Merge PDFs |
| #/smart-scan | Smart Scan |
| #/word-to-pdf | Word to PDF |
| #/pdf-to-jpg | PDF to JPG |
| #/split-pdf | Split PDF |

Use All tools to return to the dashboard. The editor stays mounted while you
navigate between tools during a browser session. Refreshing or closing the page
clears unsaved edits; download important changes before refreshing. Imported
conversion results can replace the current document with confirmation.

The phone layout includes the replacement-text editor at the top and
side-by-side Apply changes and Cancel buttons.

### Update your existing GitHub repository without losing its remote

1. Back up any extra personal changes on your PC; commit them if needed.
2. Extract this ZIP in a separate directory.
3. Open your **existing repository** in VS Code. Keep its hidden .git directory.
4. Copy the entire contents of this ZIP's PDF-Studio-React folder (src, public,
   tests, package.json, package-lock.json, index.html, netlify.toml,
   vite.config.mjs, README.md, .gitignore) into the existing repository root.
   Choose Merge folders / Replace files. Do not copy the outer folder itself
   or delete .git. Review any personal modifications before replacing files.
5. Run npm install, npm run dev, and test the tools.
6. Stop the development server with Ctrl+C; run npm test and npm run build.
7. Run git status, git add ., git commit -m "Restore dashboard and all PDF tools",
   and git push origin main.

The original uploaded ZIP contained the five dashboard files but lacked 13
original source files. This complete archive restores them and adds mobile
layout improvements. It does not include node_modules or generated dist.
