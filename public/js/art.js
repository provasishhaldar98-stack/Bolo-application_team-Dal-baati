// art.js — Bolo's flat illustrations and icons, as inline SVG strings.
// Shapes follow the Figma file "Bolo screens · restyled" (Art/* and Icon/* components).
// Flat colours only: no gradients, no shadows.

export const C = {
  ink: "#1E1B4B", iris: "#6D4AFF", coral: "#FF5A5F", sun: "#FFC93C", aqua: "#14C8B4", rose: "#FF6FB5",
  irisT: "#EFEAFF", coralT: "#FFE8E8", sunT: "#FFF4D6", aquaT: "#DDF8F4", roseT: "#FFE6F3", blue: "#3D63E6", cyan: "#3CCDF0",
};
const SKIN = "#F9A98E";
const HEART = "M0 -0.35C-0.15 -0.85 -1 -0.85 -1 -0.2C-1 0.25 -0.5 0.6 0 1C0.5 0.6 1 0.25 1 -0.2C1 -0.85 0.15 -0.85 0 -0.35Z";

const svg = (vb, body, cls = "") => `<svg viewBox="${vb}" class="${cls}" aria-hidden="true" focusable="false">${body}</svg>`;

/* ---------- Mascot: a friendly speech bubble ---------- */
function mascotG(mood = "smile") {
  const eyes = mood === "happy"
    ? `<g stroke="#fff" stroke-width="5.5" stroke-linecap="round" fill="none"><path d="M37 52q9-10 18 0"/><path d="M65 52q9-10 18 0"/></g>`
    : `<ellipse cx="46" cy="50" rx="7.5" ry="9.5" fill="#fff"/><ellipse cx="74" cy="50" rx="7.5" ry="9.5" fill="#fff"/>
       <circle cx="${mood === "listen" ? 44 : 47}" cy="52" r="4.2" fill="${C.ink}"/><circle cx="${mood === "listen" ? 72 : 75}" cy="52" r="4.2" fill="${C.ink}"/>`;
  return `<path d="M60 10c28 0 50 20 50 46S88 102 60 102c-7 0-13-1-19-3l-18 10c-3 2-7-1-6-5l5-15C14 80 10 68 10 56 10 30 32 10 60 10z" fill="${C.iris}"/>
    ${eyes}
    <path d="${mood === "listen" ? "M52 72q8 5 16 0" : "M45 67q15 14 30 0"}" stroke="#fff" stroke-width="5.5" stroke-linecap="round" fill="none"/>
    <circle cx="31" cy="66" r="6" fill="${C.rose}"/><circle cx="89" cy="66" r="6" fill="${C.rose}"/>`;
}
export const mascot = (mood) => svg("0 0 120 120", mascotG(mood));

export const listenArt = () => svg("0 0 280 170", `
  <ellipse cx="140" cy="160" rx="70" ry="8" fill="${C.irisT}"/>
  <g transform="translate(74 14) scale(1.1)">${mascotG("listen")}</g>
  <g fill="none" stroke-linecap="round" stroke-width="7">
    <path class="anim-blink" d="M58 62q-14 26 0 52" stroke="${C.rose}"/>
    <path class="anim-blink d1" d="M34 46q-24 42 0 84" stroke="${C.iris}"/>
    <path class="anim-blink" d="M222 62q14 26 0 52" stroke="${C.rose}"/>
    <path class="anim-blink d1" d="M246 46q24 42 0 84" stroke="${C.iris}"/>
  </g>`);

export function languageArt() {
  const bubbles = [
    { x: 18, y: 16, c: C.coral, t: "অ", l: "bn" }, { x: 36, y: 96, c: C.aqua, t: "அ", l: "ta" },
    { x: 244, y: 10, c: C.sun, t: "अ", l: "hi" }, { x: 256, y: 92, c: C.rose, t: "అ", l: "te" },
  ];
  return svg("0 0 340 170", `
    <ellipse cx="170" cy="160" rx="64" ry="8" fill="${C.irisT}"/>
    <g class="anim-bob"><g transform="translate(110 12)">${mascotG()}</g></g>
    ${bubbles.map((b, i) => `<g class="anim-float" style="animation-delay:${i * -0.8}s">
      <rect x="${b.x}" y="${b.y}" width="64" height="54" rx="20" fill="${b.c}"/>
      <path d="M${b.x + 18} ${b.y + 50}l-4 14 16-12z" fill="${b.c}"/>
      <text x="${b.x + 32}" y="${b.y + 29}" lang="${b.l}" text-anchor="middle" dominant-baseline="central" font-size="30" font-weight="600" fill="${C.ink}">${b.t}</text></g>`).join("")}`);
}

export function hospitalArt() {
  let windows = "";
  [58, 90, 208, 240].forEach((x) => [100, 136].forEach((y) => { windows += `<rect x="${x}" y="${y}" width="22" height="22" rx="7" fill="${C.aqua}"/>`; }));
  return svg("0 0 320 190", `
    <ellipse cx="160" cy="178" rx="150" ry="10" fill="${C.irisT}"/>
    <circle cx="276" cy="38" r="20" fill="${C.sun}"/>
    <path d="M26 60a14 14 0 0 1 26-6 11 11 0 0 1 18 8 9 9 0 0 1-2 18H30a12 12 0 0 1-4-20z" fill="${C.roseT}"/>
    <rect x="40" y="80" width="240" height="98" rx="16" fill="${C.irisT}"/>${windows}
    <rect x="32" y="72" width="256" height="16" rx="8" fill="${C.iris}"/>
    <rect x="112" y="28" width="96" height="150" rx="20" fill="${C.iris}"/>
    <circle cx="160" cy="66" r="23" fill="#fff"/>
    <rect x="153" y="52" width="14" height="28" rx="4" fill="${C.coral}"/><rect x="146" y="59" width="28" height="14" rx="4" fill="${C.coral}"/>
    <rect x="126" y="104" width="24" height="18" rx="6" fill="#fff" opacity="0.85"/><rect x="170" y="104" width="24" height="18" rx="6" fill="#fff" opacity="0.85"/>
    <path d="M138 178v-30a22 22 0 0 1 44 0v30z" fill="${C.sun}"/>`);
}

/* ---------- Doctor ---------- */
const doctorG = () => `
  <path d="M36 240c0-50 34-80 84-80s84 30 84 80z" fill="#fff"/>
  <path d="M94 164l26 50 26-50z" fill="${C.iris}"/>
  <path d="M84 168l36 48-22-4-26-38z" fill="#E4DEFF"/><path d="M156 168l-36 48 22-4 26-38z" fill="#E4DEFF"/>
  <rect x="106" y="136" width="28" height="32" rx="12" fill="${SKIN}"/>
  <circle cx="152" cy="56" r="16" fill="${C.ink}"/>
  <circle cx="76" cy="108" r="9" fill="${SKIN}"/><circle cx="164" cy="108" r="9" fill="${SKIN}"/>
  <circle cx="120" cy="104" r="44" fill="${SKIN}"/>
  <path d="M76 100c0-30 20-48 46-48 26 0 44 18 44 44-14-12-34-18-56-14-14 2-26 8-34 18z" fill="${C.ink}"/>
  <circle cx="120" cy="90" r="3" fill="${C.coral}"/>
  <circle cx="104" cy="110" r="4.5" fill="${C.ink}"/><circle cx="136" cy="110" r="4.5" fill="${C.ink}"/>
  <circle cx="93" cy="124" r="6" fill="${C.rose}" opacity="0.5"/><circle cx="147" cy="124" r="6" fill="${C.rose}" opacity="0.5"/>
  <path d="M107 125q13 11 26 0" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round" fill="none"/>
  <path d="M100 166c-8 26 2 46 20 46s26-14 26-26" stroke="${C.aqua}" stroke-width="6" stroke-linecap="round" fill="none"/>
  <circle cx="146" cy="184" r="10" fill="${C.aqua}"/><circle cx="146" cy="184" r="4" fill="#fff"/>
  <path d="${HEART}" transform="translate(176 206) scale(10)" fill="${C.coral}"/>`;

// Doctor with a badge for the department (heart for cardiology, else the stop icon).
export const doctorArt = (badge = "heart") => svg("0 0 260 240", `
  <g transform="translate(10 0)">${doctorG()}</g>
  <g class="anim-float"><circle cx="214" cy="58" r="30" fill="#fff"/>
  ${badge === "heart"
    ? `<path d="${HEART}" transform="translate(214 58) scale(17)" fill="${C.coral}"/><path d="M200 58h7l4-7 5 13 3-6h6" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    : `<text x="214" y="60" text-anchor="middle" dominant-baseline="central" font-size="30">${badge}</text>`}</g>`);

export const doctorDoorArt = (room = "14") => svg("0 0 340 260", `
  <ellipse cx="170" cy="250" rx="160" ry="10" fill="${C.sun}" opacity="0.35"/>
  <rect x="30" y="14" width="132" height="236" rx="18" fill="${C.iris}"/>
  <rect x="46" y="30" width="100" height="220" rx="10" fill="#8467FF"/>
  <circle cx="128" cy="140" r="8" fill="${C.sun}"/>
  <rect x="56" y="44" width="80" height="44" rx="14" fill="#fff"/>
  <text x="96" y="67" text-anchor="middle" dominant-baseline="central" font-size="28" font-weight="700" font-family="Poppins" fill="${C.ink}">${room}</text>
  <g transform="translate(150 68) scale(0.8)">${doctorG()}</g>`);

export const doctorTalkArt = () => svg("0 0 340 210", `
  <g transform="translate(4 18) scale(0.8)">${doctorG()}</g>
  <path d="M200 92l-18 22 32-10z" fill="#fff"/>
  <rect x="190" y="12" width="140" height="92" rx="30" fill="#fff"/>
  <path d="M232 30c0 0-20 22-20 36a20 20 0 0 0 40 0c0-14-20-36-20-36z" fill="${C.coral}"/>
  <g transform="rotate(-35 292 58)"><path d="M278 46h14v24h-14a12 12 0 0 1 0-24z" fill="${C.sun}"/><path d="M292 46h14a12 12 0 0 1 0 24h-14z" fill="${C.iris}"/></g>`);

/* ---------- Way-finding ---------- */
function ramp(x0, y0, x1, y1) {
  let posts = "";
  [0.3, 0.65, 1].forEach((t) => {
    const x = x0 + 10 + (x1 - x0 - 10) * t, y = y0 - 24 + (y1 - y0) * t;
    posts += `<path d="M${x} ${y}v22" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
  });
  return `<path d="M${x0} ${y0}L${x1} ${y1}L${x1} ${y0}Z" fill="${C.rose}"/>
    <path d="M${x0 + 10} ${y0 - 24}L${x1} ${y1 - 24}" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>${posts}`;
}
const wheelchairG = (x, y) => `<g transform="translate(${x} ${y})" stroke="${C.ink}" stroke-linecap="round" stroke-linejoin="round" fill="none">
  <circle cx="0" cy="0" r="15" stroke-width="5"/><circle cx="-2" cy="-44" r="7" fill="${C.ink}" stroke="none"/>
  <path d="M-2 -33v24h18l6 18" stroke-width="6"/></g>`;

// Arrow direction: "right" (default) or "left".
export const liftArt = (wheel = false, side = "right") => svg("0 0 300 270", `
  <ellipse cx="150" cy="222" rx="140" ry="14" fill="${C.irisT}"/>
  <rect x="78" y="18" width="144" height="204" rx="20" fill="${C.iris}"/>
  <rect x="116" y="30" width="68" height="24" rx="12" fill="${C.ink}"/><path d="M143 48l7-11 7 11z" fill="${C.sun}"/>
  <rect x="94" y="64" width="54" height="158" rx="8" fill="${C.aquaT}"/><rect x="152" y="64" width="54" height="158" rx="8" fill="${C.aquaT}"/>
  <rect x="140" y="64" width="8" height="158" fill="${C.aqua}" opacity="0.55"/><rect x="152" y="64" width="8" height="158" fill="${C.aqua}" opacity="0.55"/>
  <rect x="234" y="104" width="30" height="58" rx="15" fill="${C.irisT}"/><circle cx="249" cy="121" r="10" fill="${C.sun}"/>
  <path d="M244 124l5-7 5 7" stroke="${C.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <circle cx="249" cy="145" r="10" fill="#fff"/>
  ${wheel ? ramp(4, 222, 78, 186) + wheelchairG(34, 192) : ""}
  <g ${side === "left" ? 'transform="translate(300 0) scale(-1 1)"' : ""}>
  <path d="M64 262q0-24 36-24h134" stroke="${C.coral}" stroke-width="14" stroke-linecap="round" fill="none"/>
  <path d="M230 222l26 16-26 16z" fill="${C.coral}" stroke="${C.coral}" stroke-width="6" stroke-linejoin="round"/></g>`);

export const stairsLiftArt = (wheel = false, floor = 2) => svg("0 0 320 260", `
  <ellipse cx="160" cy="236" rx="152" ry="14" fill="${C.irisT}"/>
  ${wheel ? ramp(8, 236, 166, 170) + wheelchairG(92, 186) : `<path d="M14 236V206h34v-30h34v-30h34v-30h34v120z" fill="${C.rose}"/>`}
  <rect x="174" y="26" width="132" height="210" rx="20" fill="${C.iris}"/>
  <rect x="204" y="38" width="72" height="34" rx="14" fill="${C.ink}"/><path d="M216 61l8-12 8 12z" fill="${C.sun}"/>
  <text x="254" y="56" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="700" font-family="Poppins" fill="${C.sun}">${floor}</text>
  <rect x="190" y="84" width="48" height="152" rx="8" fill="${C.aquaT}"/><rect x="242" y="84" width="48" height="152" rx="8" fill="${C.aquaT}"/>
  <rect x="232" y="84" width="6" height="152" fill="${C.aqua}" opacity="0.55"/><rect x="242" y="84" width="6" height="152" fill="${C.aqua}" opacity="0.55"/>
  <path d="M56 70q50-48 104 -6" stroke="${C.coral}" stroke-width="10" stroke-linecap="round" fill="none"/>
  <path d="M150 50l20 20-28 4z" fill="${C.coral}" stroke="${C.coral}" stroke-width="5" stroke-linejoin="round"/>`);

// Walk straight / turn at a landmark: path with an arrow and a marker.
export const walkArt = (side = "right", wheel = false) => svg("0 0 300 230", `
  <ellipse cx="150" cy="212" rx="140" ry="12" fill="${C.irisT}"/>
  <rect x="40" y="30" width="70" height="150" rx="16" fill="${C.irisT}"/>
  <rect x="190" y="30" width="70" height="150" rx="16" fill="${C.irisT}"/>
  <rect x="56" y="48" width="38" height="38" rx="10" fill="${C.aqua}"/><rect x="206" y="48" width="38" height="38" rx="10" fill="${C.sun}"/>
  <g ${side === "left" ? 'transform="translate(300 0) scale(-1 1)"' : ""}>
    <path d="M150 210V120q0-24 24-24h70" stroke="${C.coral}" stroke-width="16" stroke-linecap="round" fill="none"/>
    <path d="M238 76l30 20-30 20z" fill="${C.coral}" stroke="${C.coral}" stroke-width="6" stroke-linejoin="round"/>
  </g>
  ${wheel ? wheelchairG(150, 196).replace(`stroke="${C.ink}"`, `stroke="${C.iris}"`) : `<circle cx="150" cy="196" r="12" fill="${C.iris}"/>`}`);

/* ---------- Arrival & results ---------- */
const BITS = [
  { x: 26, y: 40, w: 16, h: 8, r: 25, c: C.sun }, { x: 214, y: 22, w: 12, h: 12, c: C.iris, round: true },
  { x: 226, y: 206, w: 16, h: 8, r: -30, c: C.rose }, { x: 18, y: 196, w: 12, h: 12, c: C.coral, round: true },
  { x: 236, y: 120, w: 14, h: 8, r: 50, c: C.sun },
];
const bits = (list, step) => list.map((b, i) => b.round
  ? `<circle class="anim-float" style="animation-delay:${i * step}s" cx="${b.x}" cy="${b.y}" r="${b.w / 2}" fill="${b.c}"/>`
  : `<rect class="anim-float" style="animation-delay:${i * step}s" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="3" fill="${b.c}" transform="rotate(${b.r} ${b.x + b.w / 2} ${b.y + b.h / 2})"/>`).join("");

export const tickArt = () => svg("0 0 260 260", `
  <circle cx="130" cy="130" r="112" fill="#fff"/><circle cx="130" cy="130" r="88" fill="${C.aqua}"/>
  <path d="M86 133l32 32 58-64" stroke="${C.ink}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" fill="none"/>${bits(BITS, -0.6)}`);

export const testTubeArt = () => svg("0 0 280 250", `
  <ellipse cx="140" cy="236" rx="120" ry="10" fill="${C.rose}" opacity="0.25"/>
  <path d="M100 56v124a20 20 0 0 0 40 0V56z" fill="#fff"/><path d="M100 120v60a20 20 0 0 0 40 0v-60z" fill="${C.coral}"/>
  <rect x="94" y="40" width="52" height="22" rx="9" fill="${C.iris}"/>
  <path d="M156 86v98a16 16 0 0 0 32 0V86z" fill="#fff"/><path d="M156 144v40a16 16 0 0 0 32 0v-40z" fill="${C.rose}"/>
  <rect x="151" y="72" width="42" height="18" rx="8" fill="${C.sun}"/>
  <rect x="62" y="168" width="164" height="26" rx="13" fill="${C.iris}"/>
  <rect x="78" y="190" width="14" height="40" rx="6" fill="${C.iris}"/><rect x="196" y="190" width="14" height="40" rx="6" fill="${C.iris}"/>
  <g class="anim-float"><path d="M236 32c0 0-24 28-24 44a24 24 0 0 0 48 0c0-16-24-44-24-44z" fill="${C.coral}"/>
  <path d="M226 78a11 11 0 0 0 9 10" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/></g>
  <circle cx="46" cy="70" r="32" fill="#fff"/><circle cx="46" cy="70" r="26" fill="none" stroke="${C.sun}" stroke-width="6"/>
  <path d="M46 70V52M46 70l12-7" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`);

export const medicineArt = () => svg("0 0 260 240", `
  <ellipse cx="130" cy="226" rx="110" ry="10" fill="${C.coral}" opacity="0.18"/>
  <rect x="92" y="54" width="76" height="20" rx="6" fill="#fff"/>
  <rect x="82" y="24" width="96" height="36" rx="12" fill="${C.iris}"/>
  <path d="M100 32v20M116 32v20M132 32v20M148 32v20M164 32v20" stroke="#fff" stroke-width="3" opacity="0.35" stroke-linecap="round"/>
  <rect x="72" y="68" width="116" height="152" rx="30" fill="${C.coral}"/>
  <rect x="90" y="108" width="80" height="72" rx="16" fill="#fff"/>
  <rect x="123" y="122" width="14" height="44" rx="5" fill="${C.iris}"/><rect x="108" y="137" width="44" height="14" rx="5" fill="${C.iris}"/>
  <g transform="rotate(-32 218 196)"><path d="M204 184h14v24h-14a12 12 0 0 1 0-24z" fill="${C.sun}"/><path d="M218 184h14a12 12 0 0 1 0 24h-14z" fill="${C.aqua}"/></g>
  <circle cx="40" cy="204" r="17" fill="${C.rose}"/><path d="M30 204h20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);

export const paperArt = () => svg("0 0 260 220", `
  <ellipse cx="130" cy="208" rx="100" ry="9" fill="${C.irisT}"/>
  <rect x="62" y="20" width="136" height="180" rx="18" fill="#fff"/>
  <rect x="82" y="44" width="46" height="10" rx="5" fill="${C.iris}"/>
  <text x="84" y="92" font-size="34" font-weight="700" font-family="Poppins" fill="${C.ink}">℞</text>
  <rect x="82" y="112" width="96" height="8" rx="4" fill="${C.irisT}"/><rect x="82" y="130" width="80" height="8" rx="4" fill="${C.irisT}"/>
  <rect x="82" y="148" width="90" height="8" rx="4" fill="${C.irisT}"/><rect x="82" y="166" width="54" height="8" rx="4" fill="${C.irisT}"/>
  <g class="anim-float"><rect x="176" y="120" width="66" height="50" rx="14" fill="${C.ink}"/>
  <rect x="196" y="112" width="26" height="12" rx="5" fill="${C.ink}"/><circle cx="209" cy="145" r="15" fill="#fff"/><circle cx="209" cy="145" r="8" fill="${C.cyan}"/></g>`);

const CONFETTI = [
  { x: 38, y: 44, w: 16, h: 8, r: 20, c: C.sun }, { x: 84, y: 20, w: 12, h: 12, c: C.aqua, round: true },
  { x: 250, y: 36, w: 16, h: 8, r: -30, c: C.coral }, { x: 288, y: 104, w: 12, h: 12, c: C.iris, round: true },
  { x: 26, y: 128, w: 16, h: 8, r: 50, c: C.rose }, { x: 270, y: 164, w: 16, h: 8, r: 15, c: C.sun },
  { x: 58, y: 186, w: 12, h: 12, c: C.coral, round: true }, { x: 150, y: 10, w: 16, h: 8, r: -15, c: C.rose },
  { x: 206, y: 14, w: 10, h: 10, c: C.aqua, round: true }, { x: 96, y: 60, w: 12, h: 7, r: 40, c: C.iris },
];
export const celebrateArt = () => svg("0 0 320 250", `
  <ellipse cx="160" cy="226" rx="80" ry="10" fill="${C.irisT}"/>
  <g class="anim-bob"><g transform="translate(94 66) scale(1.1)">${mascotG("happy")}</g></g>
  <g class="anim-float"><path d="${HEART}" transform="translate(244 84) scale(18)" fill="${C.rose}"/></g>
  <path d="M14 84q8-10 16 0t16 0" stroke="${C.aqua}" stroke-width="5" stroke-linecap="round" fill="none"/>
  <path d="M252 214q8-10 16 0t16 0" stroke="${C.iris}" stroke-width="5" stroke-linecap="round" fill="none"/>${bits(CONFETTI, -0.5)}`);

/* ---------- Help ---------- */
export const earArt = () => svg("0 0 230 140", `
  <circle cx="80" cy="70" r="64" fill="#fff"/>
  <path d="M84 20c30 0 46 22 44 48-2 20-16 28-22 40-6 14-16 20-28 18-10-2-16-10-14-20 2-10-8-14-12-26-8-26 4-60 32-60z" fill="${SKIN}"/>
  <path d="M74 74c-2-18 8-30 22-30s22 10 20 22c-2 12-12 14-14 24" stroke="${C.coral}" stroke-opacity="0.55" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="6">
    <path d="M156 52q10 18 0 36" stroke="${C.coral}"/><path d="M174 40q18 30 0 60" stroke="${C.rose}"/>
    <path class="anim-blink" d="M198 24l10 9-10 9 10 9" stroke="${C.iris}"/>
    <path class="anim-blink d1" d="M206 84l9 8-9 8 9 8" stroke="${C.coral}"/></g>`);

export const handArt = () => svg("0 0 200 140", `
  <ellipse cx="100" cy="132" rx="60" ry="7" fill="${C.rose}" opacity="0.35"/>
  <rect x="62" y="22" width="19" height="64" rx="9.5" fill="${SKIN}"/><rect x="83" y="12" width="19" height="70" rx="9.5" fill="${SKIN}"/>
  <rect x="104" y="16" width="19" height="70" rx="9.5" fill="${SKIN}"/><rect x="125" y="30" width="18" height="60" rx="9" fill="${SKIN}"/>
  <rect x="140" y="68" width="19" height="52" rx="9.5" transform="rotate(38 149 94)" fill="${SKIN}"/>
  <rect x="60" y="56" width="84" height="72" rx="30" fill="${SKIN}"/>
  <g transform="rotate(-24 102 92)"><rect x="72" y="80" width="60" height="24" rx="12" fill="${C.rose}"/><rect x="93" y="83" width="18" height="18" rx="5" fill="#fff" opacity="0.75"/></g>
  <path d="M34 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="${C.iris}"/><path d="M172 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="${C.iris}"/>`);

/* ---------- Round toggle art (Home voice dock) ---------- */
export const wheelchairChip = () => svg("0 0 64 64", `
  <circle cx="34" cy="14" r="6.5" fill="${C.sun}"/>
  <path d="M30 22h8l3 14h9" stroke="${C.sun}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <path d="M41 36l4 12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="28" cy="44" r="11" stroke="#fff" stroke-width="4.5" fill="none"/>
  <path d="M20 28l4 10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="48" cy="50" r="3.5" fill="${C.ink}"/>`);

export const familyChip = () => svg("0 0 64 64", `
  <circle cx="19" cy="25" r="8" fill="${SKIN}"/><path d="M11 23a8 8 0 0 1 16 0z" fill="${C.ink}"/>
  <path d="M7 56c0-12 6-19 12-19s12 7 12 19z" fill="${C.coral}"/>
  <circle cx="45" cy="25" r="8" fill="${SKIN}"/><path d="M37 24a8 8 0 0 1 16-1c-3-2-9-3-16 1z" fill="${C.ink}"/><circle cx="51" cy="18" r="3.5" fill="${C.ink}"/>
  <path d="M33 56c0-12 6-19 12-19s12 7 12 19z" fill="${C.sun}"/>
  <circle cx="32" cy="38" r="6" fill="${SKIN}"/><path d="M26 37a6 6 0 0 1 12 0z" fill="${C.ink}"/>
  <path d="M24 58c0-8 4-13 8-13s8 5 8 13z" fill="#fff"/>`);

/* ---------- Stop icons (plan cards, tiles) ---------- */
export function stopIcon(kind) {
  const body = {
    reg: `<rect x="12" y="10" width="40" height="48" rx="10" fill="${C.aqua}"/><rect x="19" y="18" width="26" height="33" rx="5" fill="#fff"/>
      <rect x="23" y="5" width="18" height="11" rx="5" fill="${C.iris}"/><rect x="24" y="26" width="16" height="4" rx="2" fill="${C.aqua}"/><rect x="24" y="35" width="11" height="4" rx="2" fill="${C.aqua}"/>`,
    heart: `<path d="${HEART}" transform="translate(32 32) scale(24)" fill="${C.coral}"/>
      <path d="M12 33h10l4-8 6 15 4-7h16" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    blood: `<path d="M32 5c0 0-21 25-21 38a21 21 0 0 0 42 0C53 30 32 5 32 5z" fill="${C.rose}"/><path d="M21 44a11 11 0 0 0 9 10" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`,
    med: `<g transform="rotate(-38 30 30)"><path d="M18 20h12v22H18a11 11 0 0 1 0-22z" fill="${C.coral}"/><path d="M30 20h12a11 11 0 0 1 0 22H30z" fill="${C.iris}"/></g><circle cx="50" cy="50" r="9" fill="${C.sun}"/>`,
  }[kind];
  return svg("0 0 64 64", body);
}

/* ---------- UI icons (24 px grid, stroke = currentColor) ---------- */
const ic = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ICON = {
  arrow: ic(`<path d="M5 12h14M13 6l6 6-6 6"/>`),
  back: ic(`<path d="M19 12H5M11 6l-6 6 6 6"/>`),
  check: ic(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`),
  again: ic(`<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>`),
  send: ic(`<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>`),
  camera: ic(`<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>`),
  mic: ic(`<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>`),
  pin: ic(`<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>`),
  speaker: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`,
  help: ic(`<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>`),
  wheel: ic(`<circle cx="12" cy="4.5" r="1.6" fill="currentColor"/><path d="M11 8v6h5l2 5"/><path d="M8.5 11.5A5 5 0 1 0 15 18"/>`),
  close: ic(`<path d="M6 6l12 12M18 6L6 18"/>`),
};

export const boneArt = () => svg("0 0 200 120", `
  <ellipse cx="100" cy="108" rx="70" ry="8" fill="${C.sun}" opacity="0.45"/>
  <g transform="rotate(-14 100 56)" fill="#fff">
    <circle cx="46" cy="40" r="22"/><circle cx="46" cy="72" r="22"/><circle cx="154" cy="40" r="22"/><circle cx="154" cy="72" r="22"/>
    <rect x="46" y="38" width="108" height="36" rx="6"/></g>`);
