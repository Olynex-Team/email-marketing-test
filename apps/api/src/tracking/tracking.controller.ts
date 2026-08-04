import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TrackingService } from './tracking.service';
import {
  queryTrackingEventsSchema,
  type QueryTrackingEventsDto,
} from './dto/tracking.dto';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';

@Controller('tracking')
@UseGuards(AuthGuard)
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  /**
   * List and filter tracking events across the account.
   */
  @Get('events')
  findAll(
    @CurrentUser() user: { id: string },
    @Query(new ZodValidationPipe(queryTrackingEventsSchema))
    query: QueryTrackingEventsDto,
  ) {
    return this.trackingService.findAll(user.id, query);
  }

  /**
   * Get a single tracking event by ID.
   */
  @Get('events/:id')
  findOne(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ) {
    return this.trackingService.findById(user.id, id);
  }

  /**
   * Get all tracking events for a specific campaign.
   */
  @Get('campaigns/:campaignId')
  findByCampaign(
    @CurrentUser() user: { id: string },
    @Param('campaignId') campaignId: string,
    @Query(new ZodValidationPipe(queryTrackingEventsSchema))
    query: QueryTrackingEventsDto,
  ) {
    return this.trackingService.findByCampaign(user.id, campaignId, query);
  }

  /**
   * Get chronological event timeline for a campaign recipient.
   */
  @Get('recipients/:recipientId')
  findByRecipient(
    @CurrentUser() user: { id: string },
    @Param('recipientId') recipientId: string,
  ) {
    return this.trackingService.findByRecipient(user.id, recipientId);
  }

  /**
   * Get complete lifecycle tracking history for a contact.
   */
  @Get('contacts/:contactId')
  findByContact(
    @CurrentUser() user: { id: string },
    @Param('contactId') contactId: string,
    @Query(new ZodValidationPipe(queryTrackingEventsSchema))
    query: QueryTrackingEventsDto,
  ) {
    return this.trackingService.findByContact(user.id, contactId, query);
  }
}
