import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";

async function bootstrap() {
  // Worker is a headless app; no HTTP listener needed
  const app = await NestFactory.createApplicationContext(AppModule);
  app.enableShutdownHooks();
  console.log("Worker application is running and listening for jobs...");
}
void bootstrap();
