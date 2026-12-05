// View models for the Life OS dashboard. Dates and times arrive pre-formatted
// in the owner's timezone (see src/db/queries.ts), so cards stay presentational
// and the sample data in src/data/sample-dashboard.ts can use the same shapes.

export type Meal = "breakfast" | "lunch" | "dinner" | "snack";
export type Priority = "low" | "med" | "high";
export type VacationStatus = "idea" | "planned" | "booked" | "done";

export type FoodItem = {
  id: string;
  name: string;
  meal: Meal;
  time: string;
  /** Scheduled for today's weekday. */
  today: boolean;
  notes: string | null;
  reminders: boolean;
};

export type MedicineItem = {
  id: string;
  name: string;
  dosage: string;
  instructions: string | null;
  doses: { id: string; time: string; today: boolean }[];
  reminders: boolean;
};

export type AppointmentItem = {
  id: string;
  title: string;
  date: string;
  time: string;
  isToday: boolean;
  location: string | null;
  url: string | null;
  reminders: boolean;
};

export type VacationItem = {
  id: string;
  title: string;
  destination: string;
  dates: string;
  nights: number;
  /** Negative once the trip has started. */
  daysUntil: number;
  status: VacationStatus;
  unsplashPhotoId: string | null;
  budget: string | null;
};

export type TodoItem = {
  id: string;
  title: string;
  due: string | null;
  overdue: boolean;
  priority: Priority;
  done: boolean;
};

export type DashboardData = {
  food: FoodItem[];
  medicines: MedicineItem[];
  jobAppointments: AppointmentItem[];
  personalAppointments: AppointmentItem[];
  vacations: VacationItem[];
  todos: TodoItem[];
};
