import {
  PipeTransform,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';
import { ZodSchema } from 'zod';

export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    if (
      metadata.type === 'body' ||
      metadata.type === 'query' ||
      metadata.type === 'param'
    ) {
      try {
        const parsedValue = this.schema.parse(value);
        return parsedValue;
      } catch (error: any) {
        throw new BadRequestException({
          message: 'Validation failed',
          errors: error.errors,
        });
      }
    }
    return value;
  }
}
