import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { ApiResponseInterceptor } from './common/interceptors/api-response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS — allow web app on :3000 to call API on :4000
  app.enableCors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  });

  // Global API prefix (v1 controllers specify 'v1/...')
  app.setGlobalPrefix('api', {
    exclude: ['track/(.*)'],
  });


  // Standardized response format per ARCHITECTURE.md
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new ApiResponseInterceptor());

  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();
