import { Module } from '@nestjs/common';
import { AuthController, UsersController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailProvidersModule } from '../email-providers/email-providers.module';

@Module({
  imports: [EmailProvidersModule],
  controllers: [AuthController, UsersController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
