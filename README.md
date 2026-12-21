# Lattice Website

The [Lattice website](https://lib.kycraft.cn/) uses React 19 and Vite. The Chinese and English pages share one set of routes, components and brand assets.

## Features

- **Developer overview**: The Lattice wordmark sits alongside a muted rendering reel with chapter selection, pause and replay. Reduced-motion mode displays a static wordmark and poster. The page includes a code switcher (`Registry DSL`, `WorldLights`, `Shader DSL`, `Data-Driven v2`), 6 capability pillars, an interactive architecture inspector, a Gradle/Java configurator, a module explorer, benchmarks, and the `KuaYue` consumer spotlight.
- **Downloads** at `/downloads` and `/en/downloads` read KyCraft's Nightly `maven-metadata.xml` on page load. The latest build is selected by default. Use `?version=...` to link to a historical JAR and its dependency snippets. The repository must allow cross-origin GET requests from the site.
- **Rendering showcase** at `/showcase` and `/en/showcase`. Watch Nebula Warp Flight, Dustlight, and Gravity Reversal. Each demo links to its related guide.
- **Documentation in Chinese and English**
  - Compiled from Lattice's bilingual Markdown into checked-in page data and search indexes. Code examples and documentation use Cascadia Code and share the same syntax colors.
  - Interactive **Mermaid** diagrams (`flowchart`, `sequenceDiagram`, `stateDiagram-v2`) dynamically lazy-loaded via official `mermaid` only when needed.
  - Modal full-text search (`⌘K` / `/`) built on native `<dialog>`.
  - Responsive 3-column reader with collapsible sidebar, mobile swipeable navigation drawer (`popover="manual"` + `scroll-snap-type: x mandatory`), and right-hand TOC scrollspy (`scroll-target-group: auto` + `:target-current`).
- **Modern Web Standards**:
  - Light and dark themes with a system preference option.
  - Keyboard navigation, focus indicators, reduced-motion and forced-colors support.

## Commands

```bash
npm ci
npm run dev      # Start the Vite development server
npm run build    # Bundle the site and generate static route entry points
npm run preview  # Preview production dist/ locally
```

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
