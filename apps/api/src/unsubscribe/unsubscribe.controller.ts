import {
  Controller,
  Post,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { UnsubscribeService } from './unsubscribe.service';

@Controller('unsubscribe')
export class UnsubscribeController {
  constructor(private readonly unsubscribeService: UnsubscribeService) {}

  @Post('one-click')
  @HttpCode(HttpStatus.OK)
  async handleOneClick(
    @Query('token') token: string,
    @Body('List-Unsubscribe') listUnsubscribeBody: string,
  ) {
    if (!token) {
      throw new BadRequestException('Missing token');
    }

    if (listUnsubscribeBody !== 'One-Click') {
      throw new BadRequestException(
        'Invalid one-click unsubscribe request. Expected POST body: List-Unsubscribe=One-Click',
      );
    }

    return this.unsubscribeService.unsubscribe(token);
  }

  /**
   * Used for human-driven unsubscribes from the web UI confirmation page.
   * Expects token in the JSON body.
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  async handleWebUnsubscribe(@Body('token') token: string) {
    if (!token) {
      throw new BadRequestException('Missing token');
    }
    return this.unsubscribeService.unsubscribe(token);
  }
}
