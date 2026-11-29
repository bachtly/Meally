import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  AddSheetTabs,
  AddSheetTwoStep,
  EatOutSheetScreen,
  NewDishForm,
  NotificationPreview,
  PlanTabsScreen,
  ReminderSettings,
  WeekScreen,
} from "./PlanMockups";
import { dishes, week } from "./plan.mocks";

/**
 * Issue 121 mockups (mock data only). Open questions:
 * Q1 Add sheet: `Option A Tabs` vs `Option B Two-step`.
 * Q3 Eat-out list: `Option A Plan tab` vs `Option B Actions sheet`.
 * Q4 Notification text: `Option A Names` vs `Option B Count`.
 */
const meta = { title: "Mockups/121 Weekly plan", parameters: { layout: "fullscreen" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

// Week view
export const Week: Story = { name: "Week, cook / eat out / mixed", render: () => <WeekScreen days={week} /> };
export const WeekEmpty: Story = { name: "Week, empty", render: () => <WeekScreen days={week} state="empty" /> };
export const WeekLoading: Story = { name: "Week, loading", render: () => <WeekScreen days={week} state="loading" /> };
export const WeekError: Story = { name: "Week, error", render: () => <WeekScreen days={week} state="error" /> };
export const WeekDesktop: Story = {
  name: "Week, tablet width",
  globals: { viewport: { value: "tablet", isRotated: false } },
  render: () => <WeekScreen days={week} />,
};

// Q1: Add sheet
export const AddOptionATabsCook: Story = { name: "Q1 Option A Tabs, Cook", render: () => <AddSheetTabs tab="cook" days={week} /> };
export const AddOptionATabsEatOut: Story = { name: "Q1 Option A Tabs, Eat out", render: () => <AddSheetTabs tab="eatOut" days={week} /> };
export const AddOptionBTwoStepChoose: Story = { name: "Q1 Option B Two-step, choose", render: () => <AddSheetTwoStep step="choose" days={week} /> };
export const AddOptionBTwoStepEatOut: Story = { name: "Q1 Option B Two-step, Eat out", render: () => <AddSheetTwoStep step="eatOut" days={week} /> };

// Q3: where the eat-out list lives
export const ListOptionAPlanTab: Story = { name: "Q3 Option A Plan tab", render: () => <PlanTabsScreen tab="eatOut" days={week} items={dishes} /> };
export const ListOptionAPlanTabEmpty: Story = {
  name: "Q3 Option A Plan tab, empty",
  render: () => <PlanTabsScreen tab="eatOut" days={week} items={[]} state="empty" />,
};
export const ListOptionAPlanTabLoading: Story = {
  name: "Q3 Option A Plan tab, loading",
  render: () => <PlanTabsScreen tab="eatOut" days={week} items={dishes} state="loading" />,
};
export const ListOptionAPlanTabError: Story = {
  name: "Q3 Option A Plan tab, error",
  render: () => <PlanTabsScreen tab="eatOut" days={week} items={dishes} state="error" />,
};
export const ListOptionBActionsSheet: Story = { name: "Q3 Option B Actions sheet", render: () => <EatOutSheetScreen days={week} items={dishes} /> };
export const NewDish: Story = { name: "New eat-out dish", render: () => <NewDishForm /> };

// Reminder
export const ReminderOff: Story = { name: "Reminder settings, off", render: () => <ReminderSettings enabled={false} /> };
export const ReminderOn: Story = { name: "Reminder settings, on", render: () => <ReminderSettings enabled /> };
export const ReminderNoDevice: Story = {
  name: "Reminder settings, this device off",
  render: () => <ReminderSettings enabled deviceOn={false} />,
};

// Q4: notification text
export const NotifyOptionANames: Story = {
  name: "Q4 Option A Names",
  render: () => <NotificationPreview lines={["Lunch · Beef pho (Pho Corner)", "Dinner · Veggie stir-fry"]} />,
};
export const NotifyOptionBCount: Story = {
  name: "Q4 Option B Count",
  render: () => <NotificationPreview lines={["2 meals planned: 1 to cook, 1 eating out"]} />,
};
