import { useMemo, useState } from "react";
import { CodeTabs } from "./CodeTabs.jsx";
import { SITE_META } from "../data/site-content.mjs";

function sanitizeModId(val) {
  const cleaned = val.toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!cleaned) return "examplemod";
  return /^[a-z]/.test(cleaned) ? cleaned.slice(0, 32) : `mod_${cleaned.slice(0, 28)}`;
}

function sanitizeGroup(val) {
  const cleaned = (val || "com.example.examplemod").toLowerCase().replace(/[^a-z0-9_.]/g, "");
  return /^[a-z_][a-z0-9_]*(\.[a-z_][a-z0-9_]*)*$/.test(cleaned) ? cleaned : "com.example.examplemod";
}

export function ModStarter({ lang }) {
  const isZh = lang === "zh";
  const [rawModId, setRawModId] = useState("examplemod");
  const [rawGroupId, setRawGroupId] = useState("com.example.examplemod");
  const [buildMode, setBuildMode] = useState("composite");
  const [features, setFeatures] = useState(() => new Set(["world-lights", "data-driven"]));

  const toggleFeature = (key) => {
    setFeatures((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const modId = sanitizeModId(rawModId);
  const groupId = sanitizeGroup(rawGroupId);

  const tabItems = useMemo(() => {

    const usesDi = features.has("inject");
    const usesShaderV8 = features.has("shader-v8");
    const usesCreate = features.has("create");
    const usesDataDriven = features.has("data-driven");
    const usesWorldLights = features.has("world-lights");
    const usesJavet = features.has("javet");

    const subs = [`        substitute module('cn.kycraft.lattice:lattice') using project(':modules:library')`];
    if (usesDi) subs.push(`        substitute module('cn.kycraft.lattice:inject') using project(':modules:inject')`);
    if (usesShaderV8) subs.push(`        substitute module('cn.kycraft.lattice:shader-v8') using project(':modules:shader-v8')`);

    const settingsText =
      buildMode === "composite"
        ? `pluginManagement {\n    repositories {\n        gradlePluginPortal()\n    }\n}\n\nrootProject.name = '${modId}'\n\nincludeBuild('../Lattice') {\n    dependencySubstitution {\n${subs.join("\n")}\n    }\n}\nincludeBuild('../Lattice/modules/gradle-plugin')`
        : `pluginManagement {\n    repositories {\n        gradlePluginPortal()\n    }\n}\n\nrootProject.name = '${modId}'`;

    const latticeVersion = buildMode === "local" ? `${SITE_META.version}-nightly-local` : SITE_META.version;
    const extraDeps = [];
    if (usesDi) {
      extraDeps.push(
        `\n    // Micronaut 4.9.10 DI (optional, for @Context / @BeanOnlyIn / @Configurable)`,
        `    implementation('cn.kycraft.lattice:inject:${latticeVersion}') { transitive = false }`,
        `    implementation('io.micronaut:micronaut-inject:4.9.10') { exclude group: 'org.slf4j', module: 'slf4j-api' }`,
        `    additionalRuntimeClasspath('io.micronaut:micronaut-inject:4.9.10') { exclude group: 'org.slf4j', module: 'slf4j-api' }`,
        `    additionalRuntimeClasspath('io.micronaut:micronaut-aop:4.9.10') { exclude group: 'org.slf4j', module: 'slf4j-api' }`,
        `    annotationProcessor 'io.micronaut:micronaut-inject-java:4.9.10'`
      );
    }
    if (usesShaderV8) {
      extraDeps.push(
        `\n    // V8 Shader DSL. The aggregate already contains the Java shader classes.`,
        ...(buildMode === "local" ? [`    // In Lattice: ./gradlew :modules:shader-v8:publishMavenJavaPublicationToMavenLocal`] : []),
        `    def shaderV8 = 'cn.kycraft.lattice:shader-v8:${latticeVersion}'`,
        `    implementation(shaderV8) { exclude group: 'cn.kycraft.lattice', module: 'shader' }`,
        `    additionalRuntimeClasspath(shaderV8) { exclude group: 'cn.kycraft.lattice', module: 'shader' }`,
        `    def osName = System.getProperty('os.name').toLowerCase(Locale.ROOT)`,
        `    def os = osName.startsWith('windows') ? 'windows' : osName.startsWith('mac') ? 'macos' : osName.startsWith('linux') ? 'linux' : null`,
        `    def arch = [aarch64: 'arm64', arm64: 'arm64', amd64: 'x86_64', x86_64: 'x86_64'][System.getProperty('os.arch')]`,
        `    if (!os || !arch || (os == 'windows' && arch != 'x86_64')) throw new GradleException('Unsupported Javet V8 platform')`,
        `    additionalRuntimeClasspath "com.caoccao.javet:javet-v8-\${os}-\${arch}:5.0.1"`
      );
    }
    if (usesJavet) {
      extraDeps.push(`\n    // Optional companion mod at runtime: lattice_javet (:external:slp:javet)`);
    }

    const repoNote = buildMode === "local" ? `    mavenLocal()\n` : "";
    const buildText = `plugins {\n    id 'java-library'\n    id 'net.neoforged.moddev' version '2.0.107'\n}\n\nversion = '1.0.0'\ngroup = '${groupId}'\njava.toolchain.languageVersion = JavaLanguageVersion.of(21)\nneoForge { version = '${SITE_META.neoVersion}' }\n\nrepositories {\n${repoNote}    mavenCentral()\n    maven { url = 'https://maven.createmod.net' }\n    maven { url = 'https://maven.ithundxr.dev/snapshots' }\n}\n\ndependencies {\n    implementation('cn.kycraft.lattice:lattice:${latticeVersion}') {\n        attributes {\n            attribute(Bundling.BUNDLING_ATTRIBUTE, objects.named(Bundling, Bundling.SHADOWED))\n        }\n        transitive = false\n    }\n\n    // Create 6 companion runtime (required by lattice-library-all mixins)\n    implementation('com.simibubi.create:create-1.21.1:6.0.11-346') { transitive = false }\n    implementation('net.createmod.ponder:ponder-neoforge:1.0.92+mc1.21.1')\n    compileOnly('dev.engine-room.flywheel:flywheel-neoforge-api-1.21.1:1.0.7')\n    runtimeOnly('dev.engine-room.flywheel:flywheel-neoforge-1.21.1:1.0.7')\n    implementation('com.tterrag.registrate:Registrate:MC1.21-1.3.0+67')${extraDeps.join("\n")}\n}`;

    const className =
      modId
        .split("_")
        .filter(Boolean)
        .map((s) => s[0].toUpperCase() + s.slice(1))
        .join("") + "Mod";

    const imports = [
      `import cn.kycraft.lattice.LatticeRegistry;`,
      `import cn.kycraft.lattice.registration.Registry;`,
      `import cn.kycraft.lattice.registration.minecraft.block.BlockReg;`,
      `import cn.kycraft.lattice.registration.minecraft.item.ItemReg;`
    ];
    if (usesDi) {
      imports.push(`import io.micronaut.context.ApplicationContext;`, `import cn.kycraft.lattice.inject.ModApplicationContext;`);
    }
    if (usesWorldLights) {
      imports.push(`import cn.kycraft.lattice.rendering.effect.builtin.light.WorldLights;`, `import cn.kycraft.lattice.rendering.lighting.LightSource;`);
    }
    if (usesCreate) {
      imports.push(`import cn.kycraft.lattice.create.registration.bogey.BogeySizeReg;`);
    }
    imports.push(
      `import net.minecraft.world.item.Item;`,
      `import net.minecraft.world.level.block.Block;`,
      `import net.neoforged.api.distmarker.Dist;`,
      `import net.neoforged.bus.api.IEventBus;`,
      `import net.neoforged.fml.ModContainer;`,
      `import net.neoforged.fml.common.Mod;`,
      `import net.neoforged.fml.loading.FMLEnvironment;`
    );

    const fields = [
      `    public static final String MODID = "${modId}";`,
      `    public static final Registry REGISTRY = LatticeRegistry.getRegistryOf(MODID);`
    ];
    if (usesDi) {
      fields.push(`    public static final ApplicationContext CONTEXT = ModApplicationContext.create(${className}.class);`);
    }
    fields.push(
      `\n    public static final ItemReg<Item> SAMPLE_ITEM = ItemReg.of("sample_item", Item::new)\n            .stacksTo(64)\n            .setParent(REGISTRY);`,
      `\n    public static final BlockReg<Block> SAMPLE_BLOCK = BlockReg.of("sample_block", Block::new)\n            .strength(2.0f, 3.0f)\n            .withDefaultBlockItem("sample_block")\n            .setParent(REGISTRY);`
    );
    if (usesCreate) {
      fields.push(`\n    public static final BogeySizeReg CUSTOM_BOGEY_SIZE = new BogeySizeReg("custom_bogey", 0.5f)\n            .setParent(REGISTRY);`);
    }

    const ctorLines = usesDi
      ? `        ModApplicationContext.init(CONTEXT, modEventBus, modContainer);\n        REGISTRY.register(modEventBus);\n        if (FMLEnvironment.dist == Dist.CLIENT) {\n            REGISTRY.registerClient(modEventBus);\n        }`
      : `        REGISTRY.register(modEventBus);\n        if (FMLEnvironment.dist == Dist.CLIENT) {\n            REGISTRY.registerClient(modEventBus);\n        }`;

    const hints = [];
    if (usesDataDriven) hints.push(`    // Data-Driven v2 manifest: data/${modId}/lattice/data_driven/content.json`);
    if (usesWorldLights) {
      hints.push(
        `    // Client WorldLight example: WorldLights.spawn(level, LightSource.point(0, 65, 0).temperature(2700).intensity(30).range(14).build());`
      );
    }

    const javaText = `package ${groupId};\n\n${imports.join("\n")}\n\n@Mod(${className}.MODID)\npublic class ${className} {\n${fields.join(
      "\n"
    )}\n\n    public ${className}(IEventBus modEventBus, ModContainer modContainer) {\n${ctorLines}\n    }\n${
      hints.length ? "\n" + hints.join("\n") + "\n" : ""
    }}`;

    return [
      { id: "settings", label: "settings.gradle", lang: "groovy", filename: "settings.gradle", code: settingsText },
      { id: "build", label: "build.gradle", lang: "groovy", filename: "build.gradle", code: buildText },
      { id: "java", label: `${className}.java`, lang: "java", filename: `${className}.java`, code: javaText }
    ];
  }, [modId, groupId, buildMode, features]);

  const capabilityOptions = [
    { id: "inject", name: "Micronaut 4.9.10", desc: isZh ? "自动把依赖传给组件。" : "Pass dependencies to components automatically." },
    { id: "world-lights", name: isZh ? "场景光源" : "Scene lighting", desc: isZh ? "添加点光源、面光源或体积光。" : "Add point, area, or volumetric lights." },
    { id: "shader-v8", name: "Shader DSL · V8", desc: isZh ? "用 JavaScript 写着色器。" : "Write shaders in JavaScript." },
    { id: "data-driven", name: "Data-Driven v2", desc: isZh ? "用 JSON 配置模组内容。" : "Define mod content in JSON." },
    { id: "create", name: "Create 6", desc: isZh ? "注册轨道和转向架。" : "Register tracks and bogeys." },
    { id: "javet", name: "Javet V8", desc: isZh ? "通过 lattice_javet 运行 JavaScript。" : "Run JavaScript with lattice_javet." }
  ];

  return (
    <div className="starter-layout">
      <form className="starter-controls" onSubmit={(e) => e.preventDefault()}>
        <fieldset>
          <legend>{isZh ? "模组信息" : "Mod details"}</legend>
          <div className="starter-fields">
            <label>
              <span>Mod ID</span>
              <input
                type="text"
                name="modId"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="examplemod…"
                value={rawModId}
                onChange={(e) => setRawModId(e.target.value)}
                aria-invalid={modId !== rawModId}
                aria-describedby="mod-id-note"
                className="inline-input"
              />
              <small id="mod-id-note" aria-live="polite">
                {rawModId !== modId
                  ? (isZh ? `请检查 ID，预览使用 ${modId}` : `Check the ID. Preview uses ${modId}`)
                  : (isZh ? "小写字母开头，可含数字和下划线。" : "Start with a letter. Use lowercase letters, digits or underscores.")}
              </small>
            </label>
            <label>
              <span>Group ID</span>
              <input
                type="text"
                name="groupId"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="com.example.examplemod…"
                value={rawGroupId}
                onChange={(e) => setRawGroupId(e.target.value)}
                aria-invalid={groupId !== rawGroupId}
                aria-describedby="group-id-note"
                className="inline-input"
              />
              <small id="group-id-note" aria-live="polite">
                {rawGroupId !== groupId
                  ? (isZh ? `请输入有效包名，预览使用 ${groupId}` : `Check the package name. Preview uses ${groupId}`)
                  : (isZh ? "同时用作 Gradle 组名和 Java 包名。" : "Used for the Gradle group and Java package.")}
              </small>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>{isZh ? "接入方式" : "Integration"}</legend>
          <div className="starter-radio-row">
            <label className="starter-chip-label">
              <input
                type="radio"
                name="buildMode"
                value="composite"
                checked={buildMode === "composite"}
                onChange={() => setBuildMode("composite")}
              />
              <span>{isZh ? "源码 includeBuild" : "Source (includeBuild)"}</span>
            </label>
            <label className="starter-chip-label">
              <input
                type="radio"
                name="buildMode"
                value="local"
                checked={buildMode === "local"}
                onChange={() => setBuildMode("local")}
              />
              <span>{isZh ? "本地 Maven" : "Local Maven"}</span>
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>{isZh ? "可选功能" : "Features"}</legend>
          <div className="starter-feature-grid">
            {capabilityOptions.map((opt) => (
              <label key={opt.id} className="starter-feature-item">
                <input
                  type="checkbox"
                  name="features"
                  value={opt.id}
                  checked={features.has(opt.id)}
                  onChange={() => toggleFeature(opt.id)}
                />
                <span>
                  <span className="starter-feature-name">{opt.name}</span>
                  <span className="starter-feature-desc">{opt.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <p className="muted" aria-live="polite">
          {isZh
            ? `已选 ${features.size} 项功能。需要 Java 21、Minecraft 1.21.1 和 NeoForge 21.1.268。`
            : `${features.size} features selected. Requires Java 21, Minecraft 1.21.1, and NeoForge 21.1.268.`}
        </p>
      </form>

      <CodeTabs queryKey="file" items={tabItems} ariaLabel={isZh ? "生成的配置文件" : "Generated configuration files"} isZh={isZh} />
    </div>
  );
}
