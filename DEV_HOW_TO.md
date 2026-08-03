## Project Structure
- **client/** - VS Code extension (activates language client)
- **server/** - Language server implementation (parser, LSP features)
- **syntaxes/** - TextMate grammars, snippets, language config
- **testfiles/** - Sample PICO-8 carts for testing

## Key Commands

| Command | Purpose |
|---------|---------|
| `npm install` | Install all dependencies (root + client + server via postinstall) |
| `npm run compile` | Production build (minified via esbuild) |
| `npm run compile-nomin` | Development build (unminified, easier debugging) |
| `npm run compile-tsc -- --watch` | Watch mode for incremental TypeScript compilation |
| `npm run lint` | Run ESLint on client/server source |
| `npm run lint:fix` | Auto-fix lint issues |

## Typical Dev Loop

1. **Initial setup:**
   ```bash
   npm install
   ```

2. **Development (watch mode):**
   ```bash
   npm run watch
   ```
   This runs `tsc -b` in watch mode for both client and server, outputting to `client/out/` and `server/out/` with source maps.

3. **Run the extension:**
   - Press `F5` in VS Code to launch Extension Development Host
   - Open a `.p8` or `.lua` file to test
   - The extension loads from `client/out/` (not `out-min/`) during development

4. **Before committing:**
   ```bash
   npm run lint:fix
   npm run compile  # or compile-nomin for debugging
   ```

## Testing
- Tests are in `server/src/parser/test/` and `server/src/test/`
- Run with: `cd server && npm test` (uses Mocha)

## Publishing
```bash
npm run vscode-publish  # packages with vsce and publishes
```

## Build Outputs Explained

| Build Command | Output Location | Use Case |
|---------------|-----------------|----------|
| `npm run compile-tsc` | `client/out/`, `server/out/` | Development (F5), debugging with source maps |
| `npm run watch` | `client/out/`, `server/out/` | Live reload during development |
| `npm run compile` | `client/out-min/main.js`, `server/out-min/main.js` | Production, publishing to marketplace |
| `npm run compile-nomin` | `client/out-min/main.js`, `server/out-min/main.js` | Production debugging (unminified bundles) |

**Key distinction:** The VS Code extension `main` entry point (in package.json) points to `./client/out-min/main.js`. During development with F5, VS Code uses the compiled TypeScript output from `client/out/` because the launch config uses `--extensionDevelopmentPath` pointing to the repo root.

## Running the Extension

### Development (F5)
1. Run `npm run watch` in one terminal
2. Press `F5` in VS Code → opens Extension Development Host
3. Open any `.p8` or `.lua` file to test language features

### Permanent Local Build and Install (Without F5)
```bash
# Build production version
npm run compile

# Package as VSIX for manual install
npx vsce package

# Install in VS Code
code --install-extension pico8-ls-atomic-0.6.1.vsix
```

### Run Language Server Standalone
```bash
cd server
npm run compile
npm start  # runs node out/server.js
```
This starts the LSP server on stdio - useful for debugging server logic in isolation.