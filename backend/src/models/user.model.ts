import mongoose from "mongoose";

/** Account lifecycle state. Deactivated accounts get 403 on protected routes. */
export type AccountStatus = "active" | "deactivated";

export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

/** Local wall-clock working hours for one weekday ("HH:MM" strings). */
export interface DayWorkingHours {
  start: string;
  end: string;
}

export interface UserPreferences {
  /** IANA timezone identifier, e.g. "Europe/London". */
  timezone: string;
  emailNotifications: boolean;
  smsNotifications: boolean;
  workingHours: Record<Weekday, DayWorkingHours>;
  /** Daily task-completion goal; 0 means "no goal set". */
  dailyGoal: number;
  /** Weekly task-completion goal; 0 means "no goal set". */
  weeklyGoal: number;
}

/** Auth/account subset of the User entity (see blueprint §3). */
export interface User {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  accountStatus: AccountStatus;
  pendingEmail?: string;
  pendingPhone?: string;
  emailVerified: boolean;
  emailVerificationTokenHash?: string;
  emailVerificationExpiresAt?: Date;
  phoneVerified: boolean;
  phoneVerificationTokenHash?: string;
  phoneVerificationExpiresAt?: Date;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

function defaultWorkingHours(): Record<Weekday, DayWorkingHours> {
  return {
    mon: { start: "09:00", end: "17:00" },
    tue: { start: "09:00", end: "17:00" },
    wed: { start: "09:00", end: "17:00" },
    thu: { start: "09:00", end: "17:00" },
    fri: { start: "09:00", end: "17:00" },
    sat: { start: "09:00", end: "17:00" },
    sun: { start: "09:00", end: "17:00" },
  };
}

const dayWorkingHoursSchema = new mongoose.Schema<DayWorkingHours>(
  {
    start: { type: String, required: true },
    end: { type: String, required: true },
  },
  { _id: false },
);

const workingHoursSchema = new mongoose.Schema<Record<Weekday, DayWorkingHours>>(
  {
    mon: { type: dayWorkingHoursSchema, required: true },
    tue: { type: dayWorkingHoursSchema, required: true },
    wed: { type: dayWorkingHoursSchema, required: true },
    thu: { type: dayWorkingHoursSchema, required: true },
    fri: { type: dayWorkingHoursSchema, required: true },
    sat: { type: dayWorkingHoursSchema, required: true },
    sun: { type: dayWorkingHoursSchema, required: true },
  },
  { _id: false },
);

const preferencesSchema = new mongoose.Schema<UserPreferences>(
  {
    timezone: { type: String, required: true, default: "UTC" },
    emailNotifications: { type: Boolean, required: true, default: true },
    smsNotifications: { type: Boolean, required: true, default: false },
    workingHours: { type: workingHoursSchema, required: true, default: defaultWorkingHours },
    dailyGoal: { type: Number, required: true, min: 0, default: 0 },
    weeklyGoal: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema<User>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, trim: true, maxlength: 30 },
    passwordHash: { type: String, required: true, select: false },
    accountStatus: {
      type: String,
      enum: ["active", "deactivated"],
      default: "active",
      index: true,
    },
    pendingEmail: { type: String, lowercase: true, trim: true, maxlength: 254 },
    pendingPhone: { type: String, trim: true, maxlength: 30 },
    emailVerified: { type: Boolean, required: true, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date },
    phoneVerified: { type: Boolean, required: true, default: false },
    phoneVerificationTokenHash: { type: String, select: false },
    phoneVerificationExpiresAt: { type: Date },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date },
    preferences: { type: preferencesSchema, required: true, default: () => ({}) },
  },
  { timestamps: true },
);

export const UserModel = mongoose.model<User>("User", userSchema);
