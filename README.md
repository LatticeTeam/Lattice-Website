# Lattice Website

The [Lattice website](https://lib.kycraft.cn/) uses React 19 and Vite. The Chinese and English pages share one set of routes, components and brand assets.

## Site overview

- The homepage pairs the Lattice wordmark with a chaptered, muted reel. It includes in-game demos, four code examples, a rendering pipeline walkthrough, a Gradle and Java configurator, module links and the KuaYue case study. Reduced motion keeps the poster and wordmark still. Visitors can play the reel manually.
- `/downloads` and `/en/downloads` use the latest KyCraft Nightly by default. With `?version=...` the JAR, source link and build snippets refer to the same historical build. Local Vite servers proxy the metadata request on loopback. The public Maven server must allow the production origin.
- `/showcase` and `/en/showcase` play Nebula Warp Flight, Dustlight and Gravity Reversal. Use `?demo=dustlight` to link directly to a film.
- `/modules` and `/en/modules` support shareable category and text filters.
- The bilingual documentation reader includes full-text search (`⌘ K`, `Ctrl K` or `/`), current-section navigation, a swipeable modal drawer and a Javadoc browser. Mermaid loads on demand. Documentation and examples share Cascadia Code and syntax colors.
- Light, dark and system themes are available across the site, with keyboard focus, touch, reduced motion and forced colors support.

## Commands

Use Node 22 or later. Run these commands in the website directory.

```bash
npm ci
npm run dev      # Start the Vite development server
npm run build    # Bundle the site and generate static route entry points
npm run preview  # Preview production dist/ locally
```

## Frontend development and visual review

Follow [AGENTS.md](AGENTS.md) and the [design system](DESIGN.md). The user-level Codex skill `$frontend-design-review` lives in `~/.codex/skills/frontend-design-review/`. Its installation is independent of this repository. The project scripts work without Codex.

```bash
npm run design:read                  # Read the rules and live tokens before each change
npm run ui:review                    # Build, preview, exercise interactions and capture all page types
npm run ui:review -- --all-docs      # Also render every Markdown page in both languages at all three sizes
```

The default checks use installed Google Chrome or Playwright Chromium. If neither is available, run `npx playwright install chromium`. To repeat the review on the same production build with additional engines, run the following commands after building.

```bash
npx playwright install webkit firefox
node scripts/review-ui.mjs --browser=webkit --all-docs
node scripts/review-ui.mjs --browser=firefox --all-docs
```

Open `ui-review/index.html` and the optional `webkit/` and `firefox/` reports. Check 1440 × 900, 820 × 1180 and 390 × 844 against the design, including sections below the fold. Each report links to its own `report.json`. Review the screenshots even if the script passes. Fix any problems and repeat the review. Generated screenshots and reports stay local.

The suite checks layout around breakpoints, keyboard navigation, rapid typing, touch gestures, scroll restoration, motion preferences, loading failures and retries. Screenshots use reduced motion. Chromium also runs axe and playback tests. Nightly metadata is fixed during regression tests, and clipboard tests capture the payload in the page. Check live downloads separately at `/downloads` on the Vite preview.

## Documentation snapshots

The website builds from the documentation snapshot in this repository. Run `npm run sync-docs` to refresh it from sibling checkouts of `Lattice` and `KasugaLib-Documentation`. For custom checkout locations, pass the source directory and navigation file explicitly.

```bash
npm run sync-docs -- /path/to/Lattice/doc /path/to/KasugaLib-Documentation/mkdocs.yml
```

Commit the updated `public/docs-data/`, `public/search-index.*.json`, and `src/generated/nav-data.json` with each snapshot refresh.

## Javadoc

The Chinese and English Javadoc browsers use the existing `/docs/reference/README` and `/en/docs/reference/README` URLs. Type, package, module and search filters are shareable. Existing topic articles keep their individual URLs.

The checked-in `public/javadoc/` snapshot is generated with the JDK doclet API. Use Node 22+, JDK 21+ and a Lattice checkout. The Gradle task builds production classes and generated sources before extraction.

```bash
npm run sync-javadoc -- ../Lattice
node scripts/check-javadoc.mjs
```

The task reads main Java source sets from the configured Gradle subprojects, excluding internal mixins. It records public and protected declarations and original comments. Inherited members are accessible through linked base types. Normal website builds require no JDK.

### Automatic API refresh

The website checks the public Lattice `master` every six hours at 00:23, 06:23, 12:23 and 18:23 UTC. The first check generates the snapshot. Later checks skip the revision already recorded in `.github/javadoc-source`. No upstream workflow or cross-repository secret is needed.

Enable Actions on the website's default branch `master` and allow the publish job's `GITHUB_TOKEN` to write contents on `master`.

The read-only build job pins both repositories, validates package files against the search index and builds the site. Only the separate publish job can commit `public/javadoc/` and `.github/javadoc-source`. It never force-pushes. If `master` moves during generation, the next scheduled check retries against the latest revision. This updates the repository snapshot, not hosting configuration.

Keep API signatures and member descriptions in Java source. Use Markdown for guides, configuration schemas, lifecycle constraints and examples. The former reference landing page is a Javadoc search entry, not a second Markdown payload. Topic URLs remain available.

## Brand assets

`public/lattice-humanist-reveal.svg` is the original animated wordmark. `public/lattice.svg` uses the same outlines without motion for navigation, the footer and reduced motion. `public/favicon.svg` uses the joined t glyphs.

## Rendering footage

The MP4 files and posters live in `public/media/` and are copied into `dist/media/` by the website build. The Minecraft client and FFmpeg are needed to record or replace footage.

- **Nebula Warp Flight** (15 seconds, 720p60) uses an OBJ starship and a custom volumetric nebula pipeline to render a warp sequence and its wake.
- **Dustlight** (20 seconds) uses a depth-aware GLSL pass to integrate light through the fog in a stone gallery.
- **Gravity Reversal** (14 seconds) uses Box3D to simulate 21 rigid bodies as gravity flips and returns. Minecraft block displays render the bodies under Iris.

The homepage reel uses footage from all three clips. Dustlight and Gravity Reversal are 1080p30 captures with Iris 1.8.12, Sodium 0.6.13, and Complementary Unbound r5.9.3. Nebula uses the capture workflow documented in the Lattice `examples/nebula-sim/README.md`.

To record Dustlight and Gravity Reversal from Lattice, use Java 21 and FFmpeg. In a disposable client directory, install the compatible Iris and Sodium JARs in `mods/` and place the shader pack in `shaderpacks/`.

```bash
scripts/run-headless-client.sh \
  -PlatticeFilm=dustlight,gravity \
  -PlatticeRendererMods=false \
  -PlatticeClientDirectory=/path/to/disposable-client \
  -PlatticeFilmShaderpack=shaderpacks/ComplementaryUnbound_r5.9.3.zip
```

The client creates a recording world and writes MP4s to `debug/films/` under the client directory. Pass `-PlatticeFilmPreview=true` to sample the start, middle, and end of each film. Set `-PlatticeFilmFfmpeg=/path/to/ffmpeg` when FFmpeg is outside the client's `PATH`.
