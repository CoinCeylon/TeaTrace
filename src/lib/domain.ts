/**
 * Domain model for TeaTrace: who the actors are, which supply-chain events
 * they may record, and which fields each event carries.
 *
 * Everything the UI renders for an event (form fields, labels, icons, the
 * public verify page) is driven from this file, so adding a new stage is a
 * config change rather than a code change.
 */

export type Role = "farm" | "factory" | "exporter" | "buyer" | "auditor";

export const ROLES: Record<Role, { label: string; description: string }> = {
  farm: { label: "Estate / Grower", description: "Tea estates, smallholders and spice growers" },
  factory: { label: "Factory / Processor", description: "Withering, rolling, drying, grinding, grading" },
  exporter: { label: "Exporter", description: "Blending, packing, certification and shipping" },
  buyer: { label: "Importer / Buyer", description: "Overseas importer, brand or retailer" },
  auditor: { label: "Quality Auditor", description: "Independent lab or certification body" },
};

export type Category = "tea" | "spice";

export const PRODUCTS: { name: string; category: Category }[] = [
  { name: "Ceylon Black Tea", category: "tea" },
  { name: "Ceylon Green Tea", category: "tea" },
  { name: "Ceylon White Tea (Silver Tips)", category: "tea" },
  { name: "Ceylon Cinnamon (Alba)", category: "spice" },
  { name: "Ceylon Cinnamon (C5 Special)", category: "spice" },
  { name: "Black Pepper", category: "spice" },
  { name: "Cloves", category: "spice" },
  { name: "Cardamom", category: "spice" },
];

export const REGIONS = [
  "Nuwara Eliya",
  "Dimbula",
  "Uva",
  "Uda Pussellawa",
  "Kandy",
  "Sabaragamuwa",
  "Ruhuna",
  "Matara",
  "Galle",
  "Kegalle",
  "Matale",
];

export type FieldDef = {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "date";
  options?: string[];
  placeholder?: string;
  required?: boolean;
  unit?: string;
  /** Private fields are never shown publicly and only a salted hash goes on-chain. */
  private?: boolean;
};

export type EventType =
  | "HARVESTED"
  | "RECEIVED"
  | "PROCESSED"
  | "GRADED"
  | "QUALITY_TESTED"
  | "CERTIFIED"
  | "PACKED"
  | "TRANSFERRED"
  | "SHIPPED"
  | "DELIVERED"
  | "FLAGGED";

export type EventDef = {
  label: string;
  /** Sentence used on the public journey, e.g. "Plucked by hand" */
  publicTitle: string;
  icon: string; // lucide icon name, resolved in the UI
  roles: Role[];
  fields: FieldDef[];
  /** Field whose value is the output weight of this stage, used for the mass-balance check. */
  outputKgField?: string;
};

const PRIVATE_PRICE: FieldDef = {
  key: "price_usd_per_kg",
  label: "Price (USD / kg)",
  type: "number",
  private: true,
  placeholder: "Kept private, only a hash goes on-chain",
};

export const EVENTS: Record<EventType, EventDef> = {
  HARVESTED: {
    label: "Harvest",
    publicTitle: "Harvested at origin",
    icon: "Sprout",
    roles: ["farm"],
    outputKgField: "harvest_kg",
    fields: [
      { key: "plot", label: "Field / plot", type: "text", placeholder: "Field 7, upper division" },
      { key: "harvest_kg", label: "Harvested weight", type: "number", unit: "kg", required: true },
      { key: "elevation_m", label: "Elevation", type: "number", unit: "m" },
      { key: "method", label: "Method", type: "select", options: ["Hand plucked (two leaves and a bud)", "Hand harvested", "Peeled by hand", "Sun dried"] },
    ],
  },
  RECEIVED: {
    label: "Receive",
    publicTitle: "Received into custody",
    icon: "PackageCheck",
    roles: ["factory", "exporter", "buyer"],
    outputKgField: "received_kg",
    fields: [
      { key: "received_kg", label: "Weight received", type: "number", unit: "kg", required: true },
      { key: "condition", label: "Condition", type: "select", options: ["Good", "Minor damage", "Rejected in part"] },
    ],
  },
  PROCESSED: {
    label: "Process",
    publicTitle: "Processed at factory",
    icon: "Factory",
    roles: ["factory"],
    outputKgField: "output_kg",
    fields: [
      { key: "process", label: "Process", type: "select", options: ["Orthodox", "CTC", "Green (steamed)", "White (sun withered)", "Cinnamon quill rolling", "Drying / grinding"], required: true },
      { key: "withering_hours", label: "Withering", type: "number", unit: "hours" },
      { key: "oxidation_minutes", label: "Oxidation", type: "number", unit: "min" },
      { key: "output_kg", label: "Output weight", type: "number", unit: "kg", required: true },
    ],
  },
  GRADED: {
    label: "Grade",
    publicTitle: "Graded and sorted",
    icon: "Layers",
    roles: ["factory", "exporter"],
    fields: [
      { key: "grade", label: "Grade", type: "select", options: ["OP", "OP1", "BOP", "BOPF", "FBOP", "Pekoe", "Dust", "Alba", "C5 Special", "C4", "M5", "H1"], required: true },
      { key: "lot", label: "Lot number", type: "text" },
    ],
  },
  QUALITY_TESTED: {
    label: "Lab test",
    publicTitle: "Lab tested",
    icon: "FlaskConical",
    roles: ["auditor", "factory", "exporter"],
    fields: [
      { key: "lab", label: "Laboratory", type: "text", required: true },
      { key: "moisture_pct", label: "Moisture", type: "number", unit: "%" },
      { key: "residue", label: "Pesticide residue (EU MRL)", type: "select", options: ["Pass", "Fail"], required: true },
      { key: "report_ref", label: "Report reference", type: "text" },
    ],
  },
  CERTIFIED: {
    label: "Certify",
    publicTitle: "Certified",
    icon: "BadgeCheck",
    roles: ["auditor", "exporter"],
    fields: [
      { key: "certificate", label: "Certificate", type: "select", options: ["Pure Ceylon origin", "Organic (EU)", "Rainforest Alliance", "Fairtrade", "ISO 22000", "GI - Ceylon Cinnamon"], required: true },
      { key: "certificate_id", label: "Certificate ID", type: "text", required: true },
      { key: "valid_until", label: "Valid until", type: "date" },
    ],
  },
  PACKED: {
    label: "Pack",
    publicTitle: "Packed for export",
    icon: "Package",
    roles: ["exporter", "factory"],
    outputKgField: "net_kg",
    fields: [
      { key: "package", label: "Packaging", type: "select", options: ["Paper sacks (50 kg)", "Foil bags", "Tea chests", "Retail packs", "Bales"], required: true },
      { key: "units", label: "Units", type: "number" },
      { key: "net_kg", label: "Net weight", type: "number", unit: "kg", required: true },
    ],
  },
  TRANSFERRED: {
    label: "Hand over",
    publicTitle: "Custody handed over",
    icon: "ArrowRightLeft",
    roles: ["farm", "factory", "exporter"],
    fields: [
      { key: "vehicle", label: "Vehicle / reference", type: "text" },
      PRIVATE_PRICE,
    ],
  },
  SHIPPED: {
    label: "Ship",
    publicTitle: "Shipped overseas",
    icon: "Ship",
    roles: ["exporter"],
    fields: [
      { key: "port_of_loading", label: "Port of loading", type: "select", options: ["Colombo", "Hambantota", "Bandaranaike Intl. Airport (air freight)"], required: true },
      { key: "destination", label: "Destination", type: "text", required: true, placeholder: "Hamburg, Germany" },
      { key: "vessel", label: "Vessel / flight", type: "text" },
      { key: "container", label: "Container no.", type: "text" },
      { key: "bill_of_lading", label: "Bill of lading", type: "text", private: true },
      PRIVATE_PRICE,
    ],
  },
  DELIVERED: {
    label: "Confirm delivery",
    publicTitle: "Delivered to buyer",
    icon: "Store",
    roles: ["buyer"],
    outputKgField: "delivered_kg",
    fields: [
      { key: "delivered_kg", label: "Weight delivered", type: "number", unit: "kg", required: true },
      { key: "warehouse", label: "Warehouse", type: "text" },
    ],
  },
  FLAGGED: {
    label: "Raise a flag",
    publicTitle: "Issue reported",
    icon: "TriangleAlert",
    roles: ["auditor", "buyer", "exporter", "factory"],
    fields: [
      { key: "reason", label: "Reason", type: "select", options: ["Weight mismatch", "Quality issue", "Suspected counterfeit", "Document mismatch", "Other"], required: true },
      { key: "details", label: "Details", type: "text" },
    ],
  },
};

export const EVENT_ORDER: EventType[] = [
  "HARVESTED",
  "RECEIVED",
  "PROCESSED",
  "GRADED",
  "QUALITY_TESTED",
  "CERTIFIED",
  "PACKED",
  "TRANSFERRED",
  "SHIPPED",
  "DELIVERED",
  "FLAGGED",
];

/** Events a role may record on a batch it holds. Auditors may record on any batch. */
export function eventsForRole(role: Role): EventType[] {
  return EVENT_ORDER.filter((t) => EVENTS[t].roles.includes(role) && t !== "HARVESTED");
}

/**
 * Mass-balance tolerance. Tea loses ~75-80% of its weight between green leaf and
 * made tea, so outputs may drop a lot, but weight must never *increase* by more
 * than a small measuring error between stages. An increase is a classic sign of
 * blending in non-origin product.
 */
export const MASS_GAIN_TOLERANCE = 0.02;
