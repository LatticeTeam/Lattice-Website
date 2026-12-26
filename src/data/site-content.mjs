// Verified bilingual content & metadata for Lattice React website

export const SITE_META = {
  origin: "https://lib.kycraft.cn",
  repoUrl: "https://github.com/LatticeTeam/Lattice",
  docsRepoUrl: "https://github.com/LatticeTeam/KasugaLib-Documentation",
  version: "1.0.0",
  mcVersion: "1.21.1",
  neoVersion: "21.1.268",
  javaVersion: "21",
  gradleVersion: "8.14.3"
};

export const HERO_CODE_TABS = [
  {
    id: "registry",
    label: { zh: "Registry DSL", en: "Registry DSL" },
    lang: "java",
    filename: "ExampleMod.java — modules/core",
    code: `public static final Registry REGISTRY = LatticeRegistry.getRegistryOf(MODID);

public static final CreativeTabReg TAB = new CreativeTabReg("main_tab")
        .title(Component.translatable("itemGroup.examplemod.main_tab"))
        .icon(() -> new ItemStack(ExampleMod.SIGNAL_LAMP.getEntry()))
        .setParent(REGISTRY);

public static final BlockReg<Block> SIGNAL_LAMP = BlockReg.of("signal_lamp", Block::new)
        .strength(2.0f, 3.0f)
        .noOcclusion()
        .withDefaultBlockItem("signal_lamp")
        .configure(CreativeTabModifiers.set(TAB::getResourceLocation))
        .setParent(REGISTRY);`
  },
  {
    id: "lights",
    label: { zh: "WorldLights", en: "WorldLights" },
    lang: "java",
    filename: "WorldLights — modules/modelling",
    code: `WorldDisplayScene scene = new WorldDisplayScene();
WorldLightTarget lamp = scene.add(new WorldLightTarget(
        LightSource.point(0, 3, 0)
                .temperature(2700)
                .intensity(30)
                .range(14)
                .build()));

SceneModels models = SceneModels.open(level);
SceneModels.Entry mount = models.add(scene, new Vec3(10, 64, 10));
lamp.moveBy(2, 0, 0);
scene.transform(new Matrix4f().translation(3, 0, 0).rotateY(0.5f));`
  },
  {
    id: "shader",
    label: { zh: "Shader DSL", en: "Shader DSL" },
    lang: "javascript",
    filename: "prism-scan.js — modules/shader-v8",
    code: `const strength = ShaderParameter.floatParameter(
        "Strength", "Prism scan strength", 0.8, 0, 1);

Shader.fullscreen("showcase:prism_scan", s => {
    const uv = s.letVec2("uv", s.texCoord());
    const strengthExpr = s.exposeFloat(strength);
    const original = s.letVec4("original", s.sampler2D("SceneSampler").sample(uv));
    const glow = s.localVec3("glow", s.vec3(0, 0, 0));
    s.forRange("layer", s.i32(0), s.i32(3), layer => {
        glow.set(glow.get().add(s.vec3(0.2, 0.5, 0.9).mul(strengthExpr)));
    });
    s.fragmentColor(s.vec4(original.rgb().add(glow.get()), original.a()));
});`
  },
  {
    id: "datadriven",
    label: { zh: "Data-Driven v2", en: "Data-Driven v2" },
    lang: "json",
    filename: "data/<modid>/lattice_content/fsm_blocks.json",
    code: `{
  "blocks": [
    {
      "id": "examplemod:animated_turntable",
      "type": "proxy_model",
      "block_entity": {
        "type": "proxy_model_be",
        "params": {
          "model": "examplemod:models/be/turntable.bbmodel",
          "state_machine": "examplemod:turntable_fsm",
          "lighting_mode": "pbr"
        }
      }
    }
  ]
}`
  }
];

export const PILLARS = {
  zh: [
    {
      id: "core-di",
      title: "注册方块、物品和服务",
      body: "用 RegistryGroup 把注册项放在一起，方块、流体和网络消息就能共用命名和注册规则。客户端和服务端的代码各自加载，不会互相干扰，不需要自己写加载判断。",
      modules: ":modules:core, :modules:inject, :modules:generator",
      docSlug: "reference/README?type=cn.kycraft.lattice.registration.Reg",
      linkText: "文档",
      icon: "tree"
    },
    {
      id: "rendering",
      title: "写着色器和加光源",
      body: "用 Java 或 JavaScript（V8）写着色器，编译时检查类型。场景里可以放点光源、面光源和体积光，支持后处理、体积云和半透明合成。",
      modules: ":modules:shader, :modules:shader-v8, :modules:render-core, :modules:render-opengl",
      docSlug: "guides/world-lights",
      linkText: "文档",
      icon: "prism"
    },
    {
      id: "modelling",
      title: "加载模型和做动画",
      body: "支持六种格式：.bbmodel、.gltf、.mmd（PMX）、.obj、.geo.json 和 Minecraft 原版。用状态机切换动作，支持 IK 解算和布娃娃物理。",
      modules: ":modules:modelling, :modules:render-core",
      docSlug: "guides/modelling",
      linkText: "文档",
      icon: "cube"
    },
    {
      id: "datadriven",
      title: "用 JSON 配置内容",
      body: "内容用 JSON 定义，游戏运行时可以 /reload 重新加载，不需要重启。支持形状组合、批量文件写入和脚本异步提交。",
      modules: ":modules:data-driven, :modules:scripting, :modules:formula",
      docSlug: "guides/data-driven/intro",
      linkText: "文档",
      icon: "layers"
    },
    {
      id: "world-ui",
      title: "在游戏里放界面和蓝图",
      body: "把原版界面或 LDLib2 面板放进游戏场景，可以直接点击。支持逐层查看蓝图，或从多个机位单独输出画面。",
      modules: ":modules:modelling, :external:uip:ldlib*",
      docSlug: "explanation/world-ui-input",
      linkText: "文档",
      icon: "viewport"
    },
    {
      id: "create",
      title: "给 Create 加轨道和车厢",
      body: "适配 Create 6，注册轨道和转向架，支持多转向架车厢。服务端会同步远处装配体的简化模型，用来显示远景。",
      modules: ":modules:create, :modules:iris-compat",
      docSlug: "guides/create/multi-bogey-carriage",
      linkText: "文档",
      icon: "rail"
    }
  ],
  en: [
    {
      id: "core-di",
      title: "Register blocks, items, and services",
      body: "Put related entries in a RegistryGroup so blocks, fluids, and network messages can share namespacing and registration rules. Client and server code load separately without manual checks.",
      modules: ":modules:core, :modules:inject, :modules:generator",
      docSlug: "reference/README?type=cn.kycraft.lattice.registration.Reg",
      linkText: "Docs",
      icon: "tree"
    },
    {
      id: "rendering",
      title: "Write shaders and add lighting",
      body: "Write shaders in Java or JavaScript (V8) and compile them to GLSL 150 with type checks. Add point, area, or volumetric lights. The renderer handles post-processing, volumetric clouds, and transparency.",
      modules: ":modules:shader, :modules:shader-v8, :modules:render-core, :modules:render-opengl",
      docSlug: "guides/world-lights",
      linkText: "Docs",
      icon: "prism"
    },
    {
      id: "modelling",
      title: "Load and animate models",
      body: "Load .bbmodel, .gltf, .mmd (PMX), .obj, .geo.json, or Minecraft models. Switch animations with state machines, pose bones with IK, or run ragdoll physics.",
      modules: ":modules:modelling, :modules:render-core",
      docSlug: "guides/modelling",
      linkText: "Docs",
      icon: "cube"
    },
    {
      id: "datadriven",
      title: "Define content in JSON",
      body: "Define content in JSON and reload it in-game without restarting. Compose shapes, batch file writes with rollback, and submit scripts asynchronously.",
      modules: ":modules:data-driven, :modules:scripting, :modules:formula",
      docSlug: "guides/data-driven/intro",
      linkText: "Docs",
      icon: "layers"
    },
    {
      id: "world-ui",
      title: "Put panels and blueprints in the world",
      body: "Place a Minecraft screen or an LDLib2 panel in a scene or on a moving structure. Players can click it. Preview blueprints layer by layer, or render from multiple cameras.",
      modules: ":modules:modelling, :external:uip:ldlib*",
      docSlug: "explanation/world-ui-input",
      linkText: "Docs",
      icon: "viewport"
    },
    {
      id: "create",
      title: "Build tracks and carriages for Create",
      body: "Works with Create 6. Register tracks and bogeys with multi-bogey carriage support. The server streams simplified models for distant contraptions.",
      modules: ":modules:create, :modules:iris-compat",
      docSlug: "guides/create/multi-bogey-carriage",
      linkText: "Docs",
      icon: "rail"
    }
  ]
};

export const ARCH_NODES = {
  zh: {
    host: {
      title: "游戏对象怎么接入模型",
      summary: "方块实体、Create 转向架和移动结构通过 ProxyAdapter 交给同一套动画系统处理。每个对象有自己的 ProxySession，用来跟踪模型和动画状态。",
      points: [
        "每个对象同一时间只会有一个活动会话。",
        "模型状态在游戏线程发布。其他线程读取的是只读快照。",
        "动画更新成功提交后，结果才会写回游戏对象。"
      ],
      docSlug: "explanation/proxy/README",
      linkLabel: "阅读 Proxy 系统原理"
    },
    scope: {
      title: "每个 Tick 怎么更新动画和物理",
      summary: "游戏按固定步长处理动作切换、公式和物理。即使画面帧率变了，游戏逻辑还是按 Tick 更新。",
      points: [
        "ModelTickLoop 先应用动画，再算骨骼姿势和物理，最后更新锚点。",
        "共用 Box3D 场景的模型会一起推进物理。",
        "一个模型的所有部件读到的是同一次更新的结果。"
      ],
      docSlug: "explanation/animation/animation-scope",
      linkLabel: "阅读 AnimationScope 原理"
    },
    render: {
      title: "画面怎么交给 GPU",
      summary: "同一帧里，不同机位可以共用算好的模型姿势。渲染线程再把矩阵传给 GPU，同类模型一起画。",
      points: [
        "用 Java 或 JavaScript（V8）写的着色器在后台由 CPU 编译成 GLSL 150。",
        "GlobalModelBatcher 把能一起画的模型分组，减少单独发给 GPU 的绘制命令。",
        "光源和体积云共用后处理流程。运行时会检查 Iris 接口是否兼容。"
      ],
      docSlug: "explanation/threads",
      linkLabel: "阅读线程模型与渲染环"
    },
    resources: {
      title: "资源怎么更新，脚本怎么运行",
      summary: "MountTableVfs 可以把多个挂载点的写入一起提交或回滚，并用 SHA-256 检查文件变化。主线程把脚本任务交给独立线程，由 V8/Javet 执行。",
      points: [
        "严格模式会先检查依赖顺序，出错时指出 JSON 里的具体位置。",
        "脚本队列能放 1024 个请求。每批最多处理 64 个，时间预算是 2 ms。游戏线程提交后可以继续运行。",
        "ResourceCoordinator 在后台准备只读快照，准备好后整批替换旧资源。"
      ],
      docSlug: "explanation/data-driven/README",
      linkLabel: "阅读统一资源平台与 Ticket"
    }
  },
  en: {
    host: {
      title: "How game objects connect to models",
      summary: "Block entities, Create bogeys, and moving structures use a ProxyAdapter to connect to the animation system. A ProxySession tracks the model and animation state for each object.",
      points: [
        "Each object can have one active session at a time.",
        "The game thread publishes model state. Other threads read it from read-only snapshots.",
        "Results go back to the game object after the animation update commits."
      ],
      docSlug: "explanation/proxy/README",
      linkLabel: "Read Proxy Architecture"
    },
    scope: {
      title: "What happens during a game tick",
      summary: "The game updates animation, formulas, and physics at fixed intervals. Game logic follows those ticks even when the frame rate changes.",
      points: [
        "ModelTickLoop applies animation, solves bone poses and physics, then updates anchors.",
        "Models in the same Box3D scene advance their physics together.",
        "Every part of a model reads results from the same update."
      ],
      docSlug: "explanation/animation/animation-scope",
      linkLabel: "Read AnimationScope Design"
    },
    render: {
      title: "How the GPU draws the scene",
      summary: "Cameras can reuse the same model pose within a frame. The render thread sends matrices to the GPU and draws compatible models together.",
      points: [
        "The CPU compiles shaders written in Java or JavaScript (V8) to GLSL 150 in the background.",
        "GlobalModelBatcher groups compatible models so the GPU gets fewer draw calls.",
        "Lights and volumetric clouds share the post-processing pipeline. The library checks the Iris interfaces at runtime."
      ],
      docSlug: "explanation/threads",
      linkLabel: "Read Threading & Upload Rings"
    },
    resources: {
      title: "How resources reload and scripts run",
      summary: "MountTableVfs can commit or roll back writes across multiple mounts together. It uses SHA-256 to check for file changes. The game thread queues scripts for V8/Javet to run on a separate thread.",
      points: [
        "Strict mode checks dependency order first and points to the exact location of errors in the JSON.",
        "The script queue holds 1024 requests. Each batch handles up to 64 requests with a 2 ms budget. The game thread can keep going after it submits a request.",
        "ResourceCoordinator prepares a read-only snapshot in the background and switches to it once it is ready."
      ],
      docSlug: "explanation/data-driven/README",
      linkLabel: "Read Resource Platform & Tickets"
    }
  }
};

// The first category determines the directory group. Filters match all categories.
export const MODULES_CATALOG = [
  {
    coord: ":modules:library",
    categories: ["core"],
    side: "COMMON + CLIENT",
    zh: "聚合分发入口，将核心、注入、数据驱动、模型、渲染、Create 与脚本打包为单一 lattice-library-*-all.jar。",
    en: "Unified distribution bundle packaging core, inject, data-driven, modelling, rendering, Create, and scripting into lattice-library-*-all.jar.",
    docSlug: "getting-started/library-packaging"
  },
  {
    coord: ":modules:core",
    categories: ["core"],
    side: "COMMON + CLIENT",
    zh: "提供 Reg / RegistryGroup 声明式注册树、网络 RPC、SavedSystem、事务型 VFS、ResourceSystem 与内容子系统。",
    en: "Declarative Reg / RegistryGroup registration tree, network RPC, SavedSystem, transactional VFS, ResourceSystem, and content subsystems.",
    docSlug: "reference/README?type=cn.kycraft.lattice.registration.Reg"
  },
  {
    coord: ":modules:inject",
    categories: ["core"],
    side: "COMMON",
    zh: "封装 Micronaut 4.9.10 编译期 DI、@BeanOnlyIn 物理端隔离、Configurable 自动配置与按维度 Saved<T> 注入。",
    en: "Micronaut 4.9.10 compile-time DI, @BeanOnlyIn physical side isolation, Configurable wiring, and per-dimension Saved<T> injection.",
    docSlug: "reference/README?type=cn.kycraft.lattice.inject.ModApplicationContext"
  },
  {
    coord: ":modules:utils",
    categories: ["core"],
    side: "JVM",
    zh: "纯基础工具库：条件 Mixin 门控、代码生成标记注解、LazyRecomputable、Glob 路径匹配与 Gson 绑定。",
    en: "Core utility belt: conditional Mixin gating, codegen annotations, LazyRecomputable, Glob matchers, and GsonBindings.",
    docSlug: "reference/README"
  },
  {
    coord: ":modules:data-driven",
    categories: ["data"],
    side: "COMMON",
    zh: "JSON 数据驱动注册与 /reload 管线，支持 STRICT 多来源预检、TypeHandler、CSG 几何编译与 proxy_model 工厂。",
    en: "JSON data-driven registration & /reload pipeline with STRICT multi-source preflight, TypeHandlers, CSG shapes, and proxy_model factories.",
    docSlug: "guides/data-driven/intro"
  },
  {
    coord: ":modules:modelling",
    categories: ["modelling", "rendering"],
    side: "CLIENT + COLLISION",
    zh: "多格式模型加载（.bbmodel/.gltf/.mmd.zip/.obj/.geo.json）、FSM、Box3D 物理、WorldLights、体积云、世界 UI 与多机位输出。",
    en: "Multi-format model loaders, FSM, Box3D physics, WorldLights, volumetric clouds, world UI, blueprint display, and multi-camera outputs.",
    docSlug: "guides/modelling"
  },
  {
    coord: ":modules:render-core",
    categories: ["rendering", "modelling"],
    side: "PURE JVM",
    zh: "图形 API 无关核心（严格零 MC/LWJGL 依赖）：UML 模型/骨骼图、Caliko 1.3.8 IK、Proxy Kernel 与 ManagedAnimationScope。",
    en: "Graphics-API-agnostic core (enforced zero MC/LWJGL deps): UML models, Caliko 1.3.8 IK, Proxy Kernel, and ManagedAnimationScope.",
    docSlug: "explanation/uml-render-framework"
  },
  {
    coord: ":modules:render-opengl",
    categories: ["rendering"],
    side: "LWJGL 3.3.3",
    zh: "基于 LWJGL OpenGL 的渲染后端实现与非阻塞 GPU 上传环（含 macOS TBO orphan 特化与独立 headless GL 回归）。",
    en: "LWJGL OpenGL backend implementation with non-blocking GPU upload rings, macOS TBO orphaning, and headless GL harness.",
    docSlug: "explanation/rendering-backends"
  },
  {
    coord: ":modules:shader",
    categories: ["rendering"],
    side: "PURE JVM",
    zh: "类型化 Java Shader DSL 与 IR 编译器，输出 GLSL 150 与 MC core-shader JSON，支持跨阶段校验与 ShaderParameter。",
    en: "Typed Java Shader DSL and IR compiler targeting GLSL 150 + MC core-shader JSON with stage validation and ShaderParameters.",
    docSlug: "guides/shader-dsl"
  },
  {
    coord: ":modules:shader-v8",
    categories: ["rendering", "data"],
    side: "JVM + V8",
    zh: "通过 Javet 在 V8 中执行 JavaScript，构建与 Java DSL 相同的类型化 ShaderProgram。执行超时可配置。",
    en: "Runs JavaScript on V8 via Javet to build the same typed ShaderProgram as the Java DSL, with a configurable timeout.",
    docSlug: "guides/shader-dsl"
  },
  {
    coord: ":modules:iris-compat",
    categories: ["ecosystem", "rendering"],
    side: "CLIENT OPT",
    zh: "隔离的 Iris 1.8.14 / Sodium 0.8.14 兼容层，启动期通过 ASM 字节码探测门控并在不兼容时优雅降级。",
    en: "Isolated Iris 1.8.14 / Sodium 0.8.14 adapter using startup ASM ABI probing with graceful fallback when shaders mismatch.",
    docSlug: "guides/builtin-effects"
  },
  {
    coord: ":modules:create",
    categories: ["ecosystem"],
    side: "COMMON + CLIENT",
    zh: "Create 6 轨道与转向架注册 DSL、多转向架列车车厢、垂直姿态、Contraption 宿主与 Sable SubLevel 适配。",
    en: "Create 6 track & bogey DSLs, multi-bogey train carriages, posture control, Contraption hosts, and Sable SubLevel integration.",
    docSlug: "guides/create/multi-bogey-carriage"
  },
  {
    coord: ":modules:scripting",
    categories: ["data"],
    side: "COMMON",
    zh: "引擎无关脚本运行时：package.toml 包发现、独占 ScriptThread 事件循环、Timer 与非阻塞 ScriptTicket。",
    en: "Engine-agnostic scripting host: package.toml discovery, thread-confined ScriptThreads, timers, and non-blocking ScriptTickets.",
    docSlug: "guides/game-scripting"
  },
  {
    coord: ":modules:formula",
    categories: ["data", "modelling"],
    side: "PURE JVM",
    zh: "零 Minecraft 依赖的算术与布尔逻辑表达式求值引擎，驱动 Blockbench data_points 与动画条件表达式。",
    en: "Zero-dependency arithmetic and boolean formula evaluator powering Blockbench data_points and animation conditions.",
    docSlug: "reference/README"
  },
  {
    coord: ":modules:gradle-plugin",
    categories: ["tooling"],
    side: "GRADLE BUILD",
    zh: "提供 builder.lattice.monorepo / generator / resource-compiler / shader 四大构建插件与 Shadow 转换器。",
    en: "Provides builder.lattice.monorepo, generator, resource-compiler, and shader Gradle plugins plus Micronaut Shadow transformer.",
    docSlug: "getting-started/build-and-codegen"
  },
  {
    coord: ":modules:generator",
    categories: ["tooling"],
    side: "BUILD TIME",
    zh: "基于 JavaParser 3.27.1 的代码生成器，展开 @RegGenerator 修饰器链与 RpcV0-V10 / RpcR0-R10 接口。",
    en: "JavaParser 3.27.1 code generator expanding @RegGenerator fluent modifier chains and RpcV0-V10 / RpcR0-R10 stubs.",
    docSlug: "getting-started/build-and-codegen"
  },
  {
    coord: ":external:slp:javet",
    categories: ["data", "ecosystem"],
    side: "OPT MOD",
    zh: "独立伴生模组 lattice_javet：接入 Javet 5.0.1 V8 JavaScript 引擎与按平台自动下载器。",
    en: "Optional companion mod lattice_javet wiring Javet 5.0.1 V8 runtime with platform native library downloader.",
    docSlug: "guides/game-scripting"
  },
  {
    coord: ":external:uip:ldlib*",
    categories: ["ecosystem", "rendering"],
    side: "CLIENT OPT",
    zh: "LDLib2 2.2.44、LDLib2 Compose（Kotlin 2.1）与 ModernUI 的世界空间面板与模型预览适配模组。",
    en: "World-space panel and model preview adapters for LDLib2 2.2.44, LDLib2 Compose (Kotlin 2.1), and ModernUI.",
    docSlug: "explanation/world-ui-input"
  }
];

export const BENCHMARKS = {
  zh: [
    { label: "资源包含 10,000 个文件时写入一次 1 KiB 数据", detail: "34.68 ms → 0.46 ms（Apple M3 Max / Java 21）", metric: "75× 加速", fill: "92%" },
    { label: "分块写入 64 MiB 时的临时内存", detail: "峰值从 192 MiB 降到 0.069 MiB", metric: "99.96% ↓", fill: "98%" },
    { label: "重新扫描含 10,000 个文件的 ZIP 资源包", detail: "11.91 ms → 0.0011 ms（同句柄共享索引）", metric: "10,800×", fill: "96%" },
    { label: "查询已缓存的 RibbonDress 模型", detail: "模型有 21,397 个顶点和 263 根骨骼。复用已有请求查缓存，只计查询时间，取中位数。", metric: "0.041 µs", fill: "95%" },
    { label: "Nebula 曲速飞行演示（4K60）", detail: "使用 3 张 RGBA16F 渲染缓冲区、体积光散射和共享时钟。", metric: "3840×2160@60", fill: "88%" }
  ],
  en: [
    { label: "One 1 KiB write in a resource tree with 10,000 files", detail: "34.68 ms → 0.46 ms (Apple M3 Max / Java 21)", metric: "75× faster", fill: "92%" },
    { label: "Temporary memory for a 64 MiB chunked write", detail: "Peak allocation fell from 192 MiB to 0.069 MiB", metric: "99.96% ↓", fill: "98%" },
    { label: "Rescanning a ZIP resource pack with 10,000 files", detail: "11.91 ms → 0.0011 ms (shared ZipFile index)", metric: "10,800×", fill: "96%" },
    { label: "Looking up a cached RibbonDress model", detail: "The model has 21,397 vertices and 263 bones. This is the median lookup time when reusing the same request.", metric: "0.041 µs", fill: "95%" },
    { label: "Nebula warp flight demo (4K60)", detail: "Uses 3 RGBA16F render buffers, volumetric lighting, and a shared clock.", metric: "3840×2160@60", fill: "88%" }
  ]
};
