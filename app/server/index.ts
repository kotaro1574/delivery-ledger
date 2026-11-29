import { AuthApp } from "@server/modules/auth";
import { EntriesApp } from "@server/modules/entries";
import { GoalsApp } from "@server/modules/goals";
import { HealthCheckApp } from "@server/modules/health-check";
import { ReceiptsApp } from "@server/modules/receipts";
import { SummaryApp } from "@server/modules/summary";
import { WeatherApp } from "@server/modules/weather";
import { createApp } from "./factory";

const app = createApp().basePath("/api");

const routes = app
  .route("/auth", AuthApp)
  .route("/health-check", HealthCheckApp)
  .route("/entries", EntriesApp)
  .route("/goals", GoalsApp)
  .route("/receipts", ReceiptsApp)
  .route("/summary", SummaryApp)
  .route("/weather", WeatherApp);

export default app;
export type AppType = typeof routes;
