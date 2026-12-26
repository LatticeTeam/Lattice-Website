import { Link } from "react-router-dom";
import { useQueryChoice } from "../hooks/useQueryChoice.js";
import { ARCH_NODES } from "../data/site-content.mjs";
import { Icon } from "./Icon.jsx";

const steps = [
  { id: "host", zh: "游戏对象", en: "Game objects", api: "ProxySession" },
  { id: "scope", zh: "动画与物理", en: "Animation & physics", api: "AnimationScope" },
  { id: "render", zh: "渲染与光照", en: "Rendering & lights", api: "GlobalModelBatcher" },
  { id: "resources", zh: "资源与脚本", en: "Assets & scripts", api: "VFS + Javet" }
];

export function ArchitectureFlow({ lang }) {
  const isZh = lang === "zh";
  const [selectedKey, selectNode] = useQueryChoice("stage", steps.map(step => step.id));
  const current = ARCH_NODES[lang][selectedKey];
  const docsBase = isZh ? "/docs" : "/en/docs";

  return (
    <div className="arch-card" data-reveal>
      <div className="arch-node-grid" role="group" aria-label={isZh ? "选择要看的部分" : "Choose a topic"}>
        {steps.map((step, index) => (
          <button key={step.id} type="button" className="arch-node-btn" data-arch-node={step.id}
            aria-controls="architecture-detail" aria-pressed={selectedKey === step.id} onClick={() => selectNode(step.id)}>
            <span className="arch-step" aria-hidden="true">0{index + 1}</span>
            <span>{step[lang]}</span>
            <small translate="no">{step.api}</small>
          </button>
        ))}
      </div>
      <div className="arch-inspector" id="architecture-detail" aria-live="polite">
        <div key={selectedKey}>
          <h3>{current.title}</h3>
          <p>{current.summary}</p>
          <ul className="arch-inspector-list">
            {current.points.map(point => <li key={point}>{point}</li>)}
          </ul>
          <Link className="text-link" to={docsBase + "/" + current.docSlug}>
            {current.linkLabel} <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </div>
  );
}
