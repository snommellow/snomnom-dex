import styles from "./JukeboxArt.module.css";

// The jukebox of Pokémon Pokopia. The only picture there is of it is 160 pixels wide, so it is drawn after that one, part by part.
const X = [25, 512], TOP = 70, SIDE = 370, FOOT = 895, MID = (X[0] + X[1]) / 2, DEEP = [90, -84];
const arch = (inset: number, foot: number) => `M${X[0] + inset} ${foot}V${SIDE}A${MID - X[0] - inset} ${SIDE - TOP - inset} 0 0 1 ${X[1] - inset} ${SIDE}V${foot}`;
/** What is seen of the back and the side: from where the arch falls away to the foot. */
const from = -0.92, edge = Array.from({ length: 25 }, (_, i) => { const a = from + (i / 24) * (Math.PI / 2 - from), rx = MID - X[0], ry = SIDE - TOP; return [MID + rx * Math.sin(a), SIDE - ry * Math.cos(a)]; });
const line = (list: number[][]) => list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");
const BACK = `M${line(edge.map(([x, y]) => [x + DEEP[0], y + DEEP[1]]))}L${X[1] + DEEP[0]} ${FOOT + DEEP[1]}L${X[1]} ${FOOT}L${line([[X[1], SIDE], ...edge.toReversed()])}Z`;
const RIM = `M${line(edge.map(([x, y]) => [x + DEEP[0] * .22, y + DEEP[1] * .22]))}L${X[1] + DEEP[0] * .22} ${FOOT + DEEP[1] * .22}`;
const TUBE = arch(43, 830);

const Clasp = ({ x, y, w }: { x: number; y: number; w: number }) => <g><rect x={x} y={y} width={w} height={80} rx={15} fill="#f3d765" /><rect x={x} y={y + 30} width={w} height={22} fill="#ee7a3b" stroke="none" /><rect x={x + 10} y={y + 9} width={w - 20} height={9} rx={4} fill="#fff6c4" stroke="none" /><rect x={x} y={y} width={w} height={80} rx={15} fill="none" /></g>;
const Leaf = ({ at }: { at: string }) => <g transform={at}><path d="M0 0C-46 -28 -44 -82 0 -118C44 -82 46 -28 0 0Z" fill="#3f9156" /><path d="M0 -10V-88" fill="none" stroke="#77c07c" strokeWidth={8} /></g>;
export default function JukeboxArt() {
  return (
    <svg className={styles.art} viewBox="0 -45 625 1000" aria-hidden>
      <g transform="skewY(5)" stroke="#2a2430" strokeWidth={10} strokeLinejoin="round" strokeLinecap="round">
        <path d={BACK} fill="#b93a2b" /><path d={RIM} fill="none" stroke="#e0705c" strokeWidth={12} />
        <path d="M578 380V470M578 540V640" fill="none" stroke="#f0a99c" strokeWidth={16} />
        <path d={`${arch(0, FOOT)}Z`} fill="#8d1f22" />
        <path d={`${arch(86, FOOT - 4)}Z`} fill="#ee2b2c" />
        {/* The window, and what there is to press. */}
        <path d="M118 372V300A150 178 0 0 1 418 300V372Z" fill="#d8cda6" /><path d="M205 340H372" fill="none" stroke="#f08d7e" strokeWidth={18} /><path d="M205 300H330" fill="none" stroke="#fff3cc" strokeWidth={14} />
        <rect x={116} y={385} width={304} height={92} rx={8} fill="#e8736c" /><rect x={226} y={398} width={84} height={66} rx={8} fill="#22b8c9" /><path d="M186 400L178 462M350 400L358 462" fill="none" stroke="#f1f3f2" strokeWidth={24} />
        <rect x={176} y={496} width={184} height={30} rx={12} fill="#f1f3f2" />
        {[128, 384].map((x) => <rect key={x} className={styles.lamp} x={x} y={498} width={26} height={66} rx={12} fill="#ffe39a" />)}
        {/* The wheel, which turns while it plays. */}
        <g className={styles.wheel}>
          <circle cx={MID} cy={712} r={136} fill="#4c2027" /><circle cx={MID} cy={712} r={106} fill="none" stroke="#5ff0e6" strokeWidth={42} />
          {[0, 90, 180, 270].map((a) => <rect key={a} x={MID - 20} y={578} width={40} height={64} rx={13} fill={a % 180 ? "#f5e9bd" : "#eef1f0"} transform={`rotate(${a} ${MID} 712)`} />)}
          <circle cx={MID} cy={712} r={50} fill="#fbf4d4" /><circle cx={MID} cy={712} r={17} fill="#e8736c" stroke="none" />
        </g>
        {/* The glass tube all around, with light running through. */}
        <path d={TUBE} fill="none" strokeWidth={86} strokeLinecap="butt" /><path d={TUBE} fill="none" stroke="#5df3ea" strokeWidth={66} strokeLinecap="butt" />
        <path className={styles.light} d={TUBE} fill="none" stroke="#f1f98f" strokeWidth={24} strokeLinecap="butt" strokeDasharray="70 50" /><path d={arch(24, 830)} fill="none" stroke="#e6fffc" strokeWidth={9} strokeLinecap="butt" />
        {[375, 815].map((y) => <g key={y}><Clasp x={16} y={y} w={102} /><Clasp x={418} y={y} w={102} /></g>)}
        <Leaf at={`translate(${MID - 8} 176) rotate(-66)`} /><Leaf at={`translate(${MID + 8} 176) rotate(66)`} /><Leaf at={`translate(${MID} 126)`} />
        {[[-24, 158], [24, 158], [0, 122]].map(([x, y]) => <g key={x}><circle cx={MID + x} cy={y} r={24} fill="#ee3a30" /><circle cx={MID + x - 7} cy={y - 8} r={6} fill="#ffd3c4" stroke="none" /></g>)}
      </g>
    </svg>
  );
}
