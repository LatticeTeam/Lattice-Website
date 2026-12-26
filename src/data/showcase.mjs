export const SHOWCASE = {
  zh: {
    title: "渲染能力展示",
    description: "在 Minecraft 客户端内录制的 Lattice 渲染与物理演示。",
    pageTitle: "渲染能力展示 — Lattice"
  },
  en: {
    title: "Rendering showcase",
    description: "Lattice rendering and physics demos captured inside Minecraft.",
    pageTitle: "Rendering Showcase — Lattice"
  }
};

// Start times in the edited homepage reel, in seconds.
export const SHOWCASE_DEMOS = [
  {
    id: "nebula-warp",
    reelStart: 0,
    duration: "0:15",
    guide: "guides/nebula-demo",
    width: 1280,
    height: 720,
    zh: {
      topics: "OBJ / PBR / 体积星云",
      title: "Nebula 曲速飞行",
      description: "跟随星舰穿过体积星云。引擎蓄能后，星舰跃入曲速，云气沿航迹翻卷成尾流。",
      link: "查看 Nebula 渲染实现"
    },
    en: {
      topics: "OBJ / PBR / Volumetric nebula",
      title: "Nebula Warp Flight",
      description: "Follow a starship through a volumetric nebula as its engines charge and it jumps to warp, leaving a wake in the clouds.",
      link: "Explore the Nebula rendering pipeline"
    }
  },
  {
    id: "dustlight",
    reelStart: 4.2,
    duration: "0:20",
    guide: "guides/world-lights",
    width: 1920,
    height: 1080,
    zh: {
      topics: "体积雾 / 世界空间光源",
      title: "尘光",
      description: "镜头穿过石拱长廊。光束透过天窗和侧窗，在薄雾与浮尘中显形。",
      link: "查看世界空间光源"
    },
    en: {
      topics: "Volumetric fog / World-space lighting",
      title: "Dustlight",
      description: "Glide through a stone gallery as shafts of light reveal the haze and drifting dust beneath the skylights.",
      link: "Explore world-space lighting"
    }
  },
  {
    id: "gravity",
    reelStart: 7.8,
    duration: "0:14",
    guide: "explanation/physics",
    width: 1920,
    height: 1080,
    zh: {
      topics: "Box3D / 刚体碰撞",
      title: "重力反转",
      description: "悬空方块分批释放，在地板上翻滚碰撞。重力反转后，同一批方块落向天花板，随后再次落回地面。",
      link: "查看刚体物理"
    },
    en: {
      topics: "Box3D / Rigid-body collision",
      title: "Gravity Reversal",
      description: "Blocks drop in waves, tumbling into each other on the floor. Reverse gravity and the same bodies fall toward the ceiling before dropping back down.",
      link: "Explore rigid-body physics"
    }
  }
];
