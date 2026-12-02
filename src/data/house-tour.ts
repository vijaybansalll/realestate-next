// 3D House Tour & Architectural Specifications for Villa Lumina
// Coordinates are in metres, in the same coordinate system as house.json and the 3D model:
// x runs along the front of the house, y from front to back, z up.

export type Point = [x: number, y: number, z: number];

export type TourStop = {
  slug: string;
  camera: Point;
  target: Point;
};

export const TOUR_STOPS: TourStop[] = [
  {
    slug: "arrival",
    camera: [-1, -16, 3.2],
    target: [3, 4, 2.4],
  },
  {
    slug: "overview",
    camera: [8, -6.5, 17],
    target: [8, 4.2, 0],
  },
  {
    slug: "lounge",
    camera: [3, -2.2, 11.5],
    target: [3, 2.7, 0.3],
  },
  {
    slug: "breakfast-room",
    camera: [8.5, -2.2, 11.5],
    target: [8.5, 2.7, 0.3],
  },
  {
    slug: "garden-room",
    camera: [13.5, -2.2, 11.5],
    target: [13.5, 2.7, 0.3],
  },
  {
    slug: "linen-room",
    camera: [12.4, 2.8, 12.5],
    target: [12.4, 7.8, 0.3],
  },
  {
    slug: "courtyard-suite",
    camera: [6.6, 2.6, 13],
    target: [6.7, 7.8, 0.3],
  },
  {
    slug: "departure",
    camera: [22, -14, 5],
    target: [8, 4, 1.5],
  },
];
