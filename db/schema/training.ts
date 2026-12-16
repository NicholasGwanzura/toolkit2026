import { pgEnum, pgTable, text, timestamp, integer, numeric, uuid, boolean } from 'drizzle-orm/pg-core';

export const trainingSessionStatusEnum = pgEnum('training_session_status', [
  'scheduled',
  'open',
  'completed',
  'full',
  'pending_approval',
  'rejected',
  'cancelled',
]);

export const trainingTypeEnum = pgEnum('training_type', ['course', 'practical', 'online', 'exam', 'awareness']);
export const eventHostEnum = pgEnum('event_host', ['hevacraz', 'nou', 'partner']);

export const trainingSessions = pgTable('training_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  summary: text('summary').notNull(),
  venue: text('venue').notNull(),
  province: text('province').notNull(),
  startDate: timestamp('start_date', { withTimezone: true }).notNull(),
  endDate: timestamp('end_date', { withTimezone: true }).notNull(),
  feeUsd: numeric('fee_usd', { precision: 10, scale: 2 }).notNull(),
  seats: integer('seats').notNull(),
  seatsRemaining: integer('seats_remaining').notNull(),
  trainerName: text('trainer_name').notNull(),
  trainerEmail: text('trainer_email').notNull(),
  status: trainingSessionStatusEnum('status').notNull().default('scheduled'),
  trainingType: trainingTypeEnum('training_type').notNull().default('course'),
  host: eventHostEnum('host').notNull().default('hevacraz'),
  // Trainer-planned sessions go live only after HEVACRAZ approves them.
  createdBy: uuid('created_by'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  reviewedBy: text('reviewed_by'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  reviewNote: text('review_note'),
  editedAfterApproval: boolean('edited_after_approval').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
