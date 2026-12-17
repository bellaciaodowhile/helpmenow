import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  username: text('username').notNull().unique(),
  email: text('email'),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('customer'),
  fullName: text('full_name').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wristbands = pgTable('wristbands', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  batchNumber: integer('batch_number').notNull().default(1),
  status: text('status').notNull().default('available'),
  color: text('color').notNull().default('black'),
  size: text('size').notNull().default('standard'),
  assignedUserId: integer('assigned_user_id').references(() => users.id),
  assignedAt: timestamp('assigned_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const medicalProfiles = pgTable('medical_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  fullName: text('full_name').notNull().default(''),
  age: integer('age').notNull().default(0),
  conditionSummary: text('condition_summary').notNull().default(''),
  bloodType: text('blood_type').notNull().default(''),
  allergies: text('allergies').notNull().default('[]'),
  medications: text('medications').notNull().default('[]'),
  calmProtocol: text('calm_protocol').notNull().default('[]'),
  emergencyContactName: text('emergency_contact_name').notNull().default(''),
  emergencyContactRelation: text('emergency_contact_relation')
    .notNull()
    .default(''),
  emergencyPhone: text('emergency_phone').notNull().default(''),
  isPaused: boolean('is_paused').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  planId: text('plan_id').notNull().default('monthly'),
  billingCycleMonths: integer('billing_cycle_months').notNull().default(1),
  amountCents: integer('amount_cents').notNull().default(590),
  status: text('status').notNull().default('pending'),
  currentPeriodStart: timestamp('current_period_start'),
  currentPeriodEnd: timestamp('current_period_end'),
  lastPaidAt: timestamp('last_paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderCode: text('order_code').notNull().unique(),
  userId: integer('user_id').references(() => users.id),
  customerName: text('customer_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  profileType: text('profile_type').notNull().default('senior'),
  color: text('color').notNull().default('black'),
  size: text('size').notNull().default('standard'),
  planId: text('plan_id').notNull().default('monthly'),
  hardwarePriceCents: integer('hardware_price_cents').notNull().default(2500),
  planPriceCents: integer('plan_price_cents').notNull().default(590),
  totalCents: integer('total_cents').notNull().default(3090),
  paymentStatus: text('payment_status').notNull().default('pending'),
  paidAt: timestamp('paid_at'),
  orderStatus: text('order_status').notNull().default('pending'),
  assignedWristbandCode: text('assigned_wristband_code'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  wristbands: many(wristbands),
  orders: many(orders),
  medicalProfile: one(medicalProfiles, {
    fields: [users.id],
    references: [medicalProfiles.userId],
  }),
  subscription: one(subscriptions, {
    fields: [users.id],
    references: [subscriptions.userId],
  }),
}));

export const wristbandsRelations = relations(wristbands, ({ one }) => ({
  owner: one(users, {
    fields: [wristbands.assignedUserId],
    references: [users.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
}));
