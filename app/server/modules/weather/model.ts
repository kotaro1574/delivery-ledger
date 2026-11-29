import { z } from "zod";
import { weatherKinds } from "./analysis";

export namespace WeatherModel {
  export const PlacesQuery = z.object({
    name: z.string().trim().min(1).max(50),
  });
  export type PlacesQuery = z.infer<typeof PlacesQuery>;

  export const Location = z.object({
    name: z.string().trim().min(1).max(80),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  });
  export type Location = z.infer<typeof Location>;

  export const Group = z.object({
    kind: z.enum(weatherKinds),
    days: z.number(),
    revenuePerDay: z.number(),
    hourlyRate: z.number(),
    perDelivery: z.number(),
  });
  export type Group = z.infer<typeof Group>;

  export type YearlyResponse = {
    location: Location | null;
    groups: Group[];
    unknownDays: number;
    fetchFailed: boolean;
  };
}
