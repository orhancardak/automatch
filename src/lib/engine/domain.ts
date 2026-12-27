/** Plain lists shared with the browser. Kept free of Zod so that the client bundle stays small. */
export const POWERTRAINS = ["petrol", "diesel", "lpg", "hybrid", "phev", "bev"] as const;
export const TRANSMISSIONS = ["automatic", "manual"] as const;
export const BODY_TYPES = ["hatchback", "sedan", "suv", "wagon", "mpv"] as const;
export const CRITERIA = ["price", "runningCost", "safety", "space", "performance", "emissions"] as const;
export type Powertrain = (typeof POWERTRAINS)[number];
export type Transmission = (typeof TRANSMISSIONS)[number];
export type BodyType = (typeof BODY_TYPES)[number];
export type Criterion = (typeof CRITERIA)[number];

/** Ways of using a car that make a known issue more likely or more relevant. */
export const USE_TRIGGERS = ["short_trips", "city", "high_mileage", "motorway", "fast_charging", "long_parking", "cold", "heat", "towing"] as const;
export type UseTrigger = (typeof USE_TRIGGERS)[number];

/** Parts and services whose prices are collected, in the order they are shown. */
export const PART_KINDS = ["periodic_service", "oil_filter", "air_filter", "cabin_filter", "front_pads", "front_discs", "battery_12v", "tyre", "timing_kit", "clutch_kit", "windscreen", "headlight", "front_bumper", "door_mirror"] as const;
export type PartKind = (typeof PART_KINDS)[number];
export const PART_GRADES = ["original", "aftermarket", "authorised_service"] as const;
export type PartGrade = (typeof PART_GRADES)[number];
