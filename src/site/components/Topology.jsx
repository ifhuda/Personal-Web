import { Link } from "react-router";

// Hub-and-spoke SD-WAN with an ADVPN shortcut, drawn from the ADVPN lab.
// Links draw in once on load, then a single packet takes the spoke-to-spoke shortcut.
const NODES = {
  hq: { x: 70, y: 150, label: "HQ", sub: "FortiGate hub" },
  ispA: { x: 230, y: 80, label: "ISP A" },
  ispB: { x: 230, y: 220, label: "ISP B" },
  br1: { x: 400, y: 50, label: "Branch 1" },
  br2: { x: 400, y: 150, label: "Branch 2" },
  br3: { x: 400, y: 250, label: "Branch 3" },
};

const LINKS = [
  ["hq", "ispA", 0],
  ["hq", "ispB", 120],
  ["ispA", "br1", 450],
  ["ispA", "br2", 550],
  ["ispB", "br2", 650],
  ["ispB", "br3", 750],
];

const len = (a, b) => Math.round(Math.hypot(b.x - a.x, b.y - a.y));

export default function Topology({ projectSlug }) {
  // Shortcut curves to the right of the branches: Branch 1 → Branch 3 without the hub.
  const shortcut = "M 412 50 C 495 60, 495 240, 412 250";
  return (
    <figure className="w-full">
      <svg
        viewBox="10 20 500 280"
        className="h-auto w-full"
        role="img"
        aria-labelledby="topo-title topo-desc"
      >
        <title id="topo-title">SD-WAN topology</title>
        <desc id="topo-desc">
          A head-office FortiGate connects to three branches over two internet providers. A dashed ADVPN
          shortcut links Branch 1 directly to Branch 3.
        </desc>
        {LINKS.map(([a, b, delay]) => {
          const A = NODES[a];
          const B = NODES[b];
          return (
            <line
              key={a + b}
              x1={A.x} y1={A.y} x2={B.x} y2={B.y}
              className="topo-link stroke-line"
              strokeWidth="1.5"
              style={{ "--len": len(A, B), "--delay": `${delay}ms` }}
            />
          );
        })}
        <path d={shortcut} fill="none" className="topo-shortcut stroke-signal" strokeWidth="1.5" />
        <circle r="4" className="topo-packet fill-signal">
          <animateMotion dur="1.6s" begin="2.5s" fill="freeze" path={shortcut} />
        </circle>
        {Object.entries(NODES).map(([key, n], i) => {
          const isHub = key === "hq";
          const isIsp = key.startsWith("isp");
          return (
            <g key={key} className="topo-node" style={{ "--delay": `${i * 90}ms` }}>
              {isIsp ? (
                <circle cx={n.x} cy={n.y} r="9" className="fill-abyss stroke-fog" strokeWidth="1.25" />
              ) : (
                <rect
                  x={n.x - (isHub ? 14 : 10)} y={n.y - (isHub ? 14 : 10)}
                  width={isHub ? 28 : 20} height={isHub ? 28 : 20} rx="4"
                  className={isHub ? "fill-signal/15 stroke-signal" : "fill-abyss stroke-mist/70"}
                  strokeWidth="1.5"
                />
              )}
              <text
                x={n.x}
                y={n.y + (isHub ? 36 : 30)}
                textAnchor="middle"
                className="fill-fog text-[14px]"
              >
                {n.label}
              </text>
              {n.sub && (
                <text x={n.x} y={n.y + 52} textAnchor="middle" className="fill-fog/80 text-[12px]">
                  {n.sub}
                </text>
              )}
            </g>
          );
        })}
        <text x="506" y="154" textAnchor="end" className="topo-shortcut fill-signal text-[12px]" style={{ strokeDasharray: "none" }}>
          ADVPN
        </text>
      </svg>
      <figcaption className="mt-2 text-xs text-fog">
        Hub-and-spoke SD-WAN with an on-demand branch-to-branch tunnel.{" "}
        {projectSlug && (
          <Link to={`/projects/${projectSlug}`} className="link">
            See the lab
          </Link>
        )}
      </figcaption>
    </figure>
  );
}
