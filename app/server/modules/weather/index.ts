import { zValidator } from "@hono/zod-validator";
import { createApp } from "@server/factory";
import { requireAuth } from "@server/lib/auth-utils";
import { WeatherModel } from "./model";
import { WeatherService } from "./service";

export const WeatherApp = createApp()
  .get("/places", zValidator("query", WeatherModel.PlacesQuery), async (c) => {
    await requireAuth(c.req.raw.headers);
    const { name } = c.req.valid("query");
    return c.json({ places: await WeatherService.searchPlaces(name) });
  })
  .put("/location", zValidator("json", WeatherModel.Location), async (c) => {
    const session = await requireAuth(c.req.raw.headers);
    const location = c.req.valid("json");
    return c.json(await WeatherService.setLocation(session.user.id, location));
  });
