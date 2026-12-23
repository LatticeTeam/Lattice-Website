import { useQueryChoice } from "../hooks/useQueryChoice.js";
import { ARCH_NODES } from "../data/site-content.mjs";
import { useViewNavigate } from "../hooks/useViewNavigate.js";

export function ArchitectureFlow({ lang }) {
  const isZh = lang === "zh";
  const viewNavigate = useViewNavigate();

  const nodes = ARCH_NODES[lang];
  const [selectedKey, selectNode] = useQueryChoice("stage", Object.keys(nodes));
  const current = nodes[selectedKey];
  const docsBase = isZh ? "/docs" : "/en/docs";

  const buttons = [
    { key: "host", name: isZh ? "游戏对象" : "Game objects" },
    { key: "scope", name: isZh ? "动画和物理" : "Animation and physics" },
    { key: "render", name: isZh ? "绘制画面" : "Drawing a frame" },
    { key: "resources", name: isZh ? "资源和脚本" : "Resources and scripts" }
  ];

  return (
    <div className="arch-card">
      <div className="arch-body">
        <div className="arch-diagram-wrap">
          <svg aria-hidden="true" viewBox="0 0 640 120" width="640" height="120" xmlns="http://www.w3.org/2000/svg">
            <rect
              x="8"
              y="24"
              width="128"
              height="68"
              rx="12"
              fill={selectedKey === "host" ? "var(--bg-muted)" : "var(--bg-elevated)"}
              stroke={selectedKey === "host" ? "var(--brand)" : "var(--border-subtle)"}
              strokeWidth={selectedKey === "host" ? "2.2" : "1.6"}
            />
            <text x="72" y="54" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text-primary)">
              Game Tick
            </text>
            <text x="72" y="72" textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
              ProxySession
            </text>

            <path d="M 136 58 H 174" stroke="var(--text-muted)" strokeWidth="2" fill="none" />

            <rect
              x="174"
              y="24"
              width="128"
              height="68"
              rx="12"
              fill={selectedKey === "scope" ? "var(--bg-muted)" : "var(--bg-elevated)"}
              stroke={selectedKey === "scope" ? "var(--brand)" : "var(--border-subtle)"}
              strokeWidth={selectedKey === "scope" ? "2.2" : "1.6"}
            />
            <text x="238" y="54" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text-primary)">
              AnimationScope
            </text>
            <text x="238" y="72" textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
              IK + Box3D
            </text>

            <path d="M 302 58 H 340" stroke="var(--text-muted)" strokeWidth="2" fill="none" />

            <rect
              x="340"
              y="24"
              width="128"
              height="68"
              rx="12"
              fill={selectedKey === "render" ? "var(--bg-muted)" : "var(--bg-elevated)"}
              stroke={selectedKey === "render" ? "var(--brand)" : "var(--border-subtle)"}
              strokeWidth={selectedKey === "render" ? "2.2" : "1.6"}
            />
            <text x="404" y="54" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text-primary)">
              Render Thread
            </text>
            <text x="404" y="72" textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
              Batcher + Lights
            </text>

            <path d="M 468 58 H 506" stroke="var(--text-muted)" strokeWidth="2" fill="none" />

            <rect
              x="506"
              y="24"
              width="126"
              height="68"
              rx="12"
              fill={selectedKey === "resources" ? "var(--bg-muted)" : "var(--bg-elevated)"}
              stroke={selectedKey === "resources" ? "var(--brand)" : "var(--border-subtle)"}
              strokeWidth={selectedKey === "resources" ? "2.2" : "1.6"}
            />
            <text x="569" y="54" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text-primary)">
              VFS &amp; Script
            </text>
            <text x="569" y="72" textAnchor="middle" fontSize="10.5" fill="var(--text-muted)">
              Snapshot + Ticket
            </text>
          </svg>

          <ol className="visually-hidden">
            <li>{isZh ? "游戏刻：ProxySession 在每刻收集并同步游戏对象的状态。" : "Game tick: ProxySession collects and syncs game object state each tick."}</li>
            <li>{isZh ? "动画和物理：AnimationScope 运行 IK 解算和 Box3D 物理。" : "Animation and physics: AnimationScope runs IK solving and Box3D physics."}</li>
            <li>{isZh ? "绘制画面：渲染线程用 Batcher 提交批次并处理光照。" : "Drawing a frame: the render thread submits batches with Batcher and applies lights."}</li>
            <li>{isZh ? "资源和脚本：VFS 与脚本提供资源快照和调度票据。" : "Resources and scripts: VFS and scripts provide resource snapshots and scheduling tickets."}</li>
          </ol>

          <div className="arch-node-grid" role="group" aria-label={isZh ? "选择要看的部分" : "Choose a topic"}>
            {buttons.map((b) => (
              <button
                key={b.key}
                type="button"
                className="arch-node-btn"
                data-arch-node={b.key}
                aria-pressed={selectedKey === b.key}
                onClick={() => selectNode(b.key)}
              >
                <span className="arch-node-name">{b.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="arch-inspector">
          <div aria-live="polite">
            <h3>{current.title}</h3>
            <p className="muted" style={{ marginBlock: "0.65rem 0.9rem", fontSize: "0.93rem" }}>
              {current.summary}
            </p>
            <ul className="arch-inspector-list">
              {current.points.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </div>
          <a
            className="pillar-link"
            href={`${docsBase}/${current.docSlug}`}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              viewNavigate(`${docsBase}/${current.docSlug}`);
            }}
          >
            {current.linkLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
