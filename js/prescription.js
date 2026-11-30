// prescription.js — reads the prescription and checks the hospital pharmacy.
// No AI key: a clearly labelled DEMO read (a sample result for this doctor).
// With a key (finale build): the photo would go to a vision model instead.

export function aiKeySet() {
  try { return Boolean(window.BOLO_CONFIG && window.BOLO_CONFIG.aiKey); } catch { return false; }
}

export async function readPrescription(file, dept, pharmacy) {
  // Small wait so the person sees that Bolo is reading.
  await new Promise((r) => setTimeout(r, 1600));
  const sample = pharmacy.demoPrescriptions[dept] || pharmacy.demoPrescriptions.default;
  return {
    demo: true,
    reason: aiKeySet() ? "ai-not-built" : "no-key",
    tests: sample.tests.slice(),
    medicines: sample.medicines.slice(),
    photoUrl: file ? URL.createObjectURL(file) : null,
  };
}

// Apply staff notices (e.g. "counter 2 closed, use counter 4").
export function counterFor(counter, notices) {
  let c = counter;
  for (const n of notices) {
    if (n.closed != null && n.closed === c && n.useInstead != null) c = n.useInstead;
  }
  return c;
}

// Check each medicine against the pharmacy list.
export function checkMedicines(ids, pharmacy, notices = []) {
  const items = ids.map((id) => {
    const m = pharmacy.medicines.find((x) => x.id === id) || { id, name: id, inStock: false };
    const counter = m.inStock ? counterFor(m.counter, notices) : null;
    return { id, name: m.name, inStock: m.inStock, counter };
  });
  const available = items.filter((i) => i.inStock);
  const outside = items.filter((i) => !i.inStock);
  // Most common counter among the available medicines.
  const counts = {};
  available.forEach((i) => { counts[i.counter] = (counts[i.counter] || 0) + 1; });
  const mainCounter = Number(Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0]) || counterFor(4, notices);
  return { items, available, outside, mainCounter };
}
