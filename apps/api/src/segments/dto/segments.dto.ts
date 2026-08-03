import {
  createSegmentSchema,
  updateSegmentSchema,
  querySegmentsSchema,
  previewSegmentRulesSchema,
  querySegmentContactsSchema,
  segmentRulesSchema,
  type CreateSegmentInput,
  type UpdateSegmentInput,
  type QuerySegmentsInput,
  type PreviewSegmentRulesInput,
  type QuerySegmentContactsInput,
  type SegmentRules,
  type SegmentCondition,
} from '@repo/validation';

export {
  createSegmentSchema,
  updateSegmentSchema,
  querySegmentsSchema,
  previewSegmentRulesSchema,
  querySegmentContactsSchema,
  segmentRulesSchema,
};

export type CreateSegmentDto = CreateSegmentInput;
export type UpdateSegmentDto = UpdateSegmentInput;
export type QuerySegmentsDto = QuerySegmentsInput;
export type PreviewSegmentRulesDto = PreviewSegmentRulesInput;
export type QuerySegmentContactsDto = QuerySegmentContactsInput;
export type SegmentRulesDto = SegmentRules;
export type SegmentConditionDto = SegmentCondition;
