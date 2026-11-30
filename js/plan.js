// plan.js — turns "why I came" into an ordered plan of stops,
// and turns two places into spoken walking steps.
// Wheelchair ON: lift and ramps only, never stairs or steps.

export function newPlan(dept) {
  return [
    { id: "registration", status: "todo" },
    { id: dept, status: "todo" },
    { id: "pharmacy", status: "todo" },
  ];
}

// Insert tests (blood test, x-ray) right after the doctor, before medicines.
export function addTests(plan, tests) {
  const out = plan.filter((s) => !tests.includes(s.id));
  const pharmacyAt = out.findIndex((s) => s.id === "pharmacy");
  const insertAt = pharmacyAt === -1 ? out.length : pharmacyAt;
  const added = tests.map((id) => ({ id, status: "todo", isNew: true }));
  out.splice(insertAt, 0, ...added);
  return out;
}

export function currentIndex(plan) {
  const i = plan.findIndex((s) => s.status !== "done");
  return i === -1 ? plan.length : i;
}

// Build walking steps from one place to another.
// Each step: {key, params, icon, accessible (true if changed for wheelchair)}
export function route(places, fromId, toId, wheelchair, labelOverride) {
  const from = places[fromId] || places.gate;
  const to = places[toId];
  const steps = [];
  const label = labelOverride || to.label;

  if (from.kind === "gate") {
    steps.push({ key: "t.enter_gate", icon: "🏥" });
    steps.push(wheelchair
      ? { key: "t.ramp_gate", icon: "♿", accessible: true }
      : { key: "t.front_steps", icon: "🪜" });
  }

  const changeBlock = from.kind !== "gate" && from.block !== to.block;
  // Come down first if we need to change block from an upper floor.
  if (changeBlock && from.floor > 0) {
    steps.push(wheelchair
      ? { key: "t.lift_down", icon: "🛗", accessible: true }
      : { key: "t.stairs_down", icon: "🪜" });
  }
  if (changeBlock) {
    steps.push(wheelchair
      ? { key: "t.cross_ramp", params: { block: to.block }, icon: "♿", accessible: true }
      : { key: "t.cross_steps", params: { block: to.block }, icon: "🚶" });
  }

  // Going up. Without wheelchair: stairs for floor 1, lift for higher floors.
  const startFloor = changeBlock || from.kind === "gate" ? 0 : from.floor;
  if (to.floor !== startFloor && to.floor > 0) {
    const useLift = wheelchair || to.floor >= 2;
    if (useLift) {
      steps.push({ key: "t.go_lift", params: { side: { _side: to.side === "left" ? "right" : "left" } }, icon: "🛗", accessible: wheelchair && to.floor < 2 });
      steps.push({ key: "t.lift_to", params: { floor: to.floor }, icon: "🔼", accessible: wheelchair && to.floor < 2 });
    } else {
      steps.push({ key: "t.stairs_to", params: { floor: to.floor }, icon: "🪜" });
    }
  } else if (to.floor === 0 && startFloor > 0) {
    steps.push(wheelchair
      ? { key: "t.lift_down", icon: "🛗", accessible: true }
      : { key: "t.stairs_down", icon: "🪜" });
  }

  if (to.landmark) {
    steps.push({ key: "t.turn_at", params: { side: { _side: to.side }, lm: { _lm: to.landmark } }, icon: landmarkIcon(to.landmark) });
  }
  steps.push({ key: "t.find", params: { label: { _label: label }, side: { _side: to.side } }, icon: to.icon || "📍", final: true });
  return steps;
}

function landmarkIcon(lm) {
  return { helpdesk: "🙋", water: "🚰", canteen: "🍵", bluedoor: "🚪", benches: "🪑", plant: "🪴", board: "📋", lift: "🛗" }[lm] || "📍";
}

// Turn a plan into plain text for "Send plan to family".
export function planText(plan, places, hospitalName, lang, tr, labelFor) {
  const lines = plan.map((s, i) => {
    const p = places[s.id];
    const tick = s.status === "done" ? "✓" : `${i + 1}.`;
    return `${tick} ${tr(p.name)} (${labelFor(s.id)}, Block ${p.block}, floor ${p.floor === 0 ? "G" : p.floor})`;
  });
  return `Bolo · ${tr(hospitalName)}\n${lines.join("\n")}`;
}
