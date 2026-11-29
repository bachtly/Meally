/**
 * Presentational mockups for issue 121 (weekly plan with eat-out and reminders). Props only: no network, no stores.
 * Rendered by `WeeklyPlan.stories.tsx`; the real screens come in the slice PRs.
 */
import { Bell, ChevronLeft, ChevronRight, CookingPot, Ellipsis, MapPin, Plus, Search, StickyNote, UtensilsCrossed } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, Button, EmptyState, Field, IconButton, Input, Skeleton, Switch, Tabs, TabsContent, TabsList, TabsTrigger, cn } from "../../ui";
import { dayKind, dishes as allDishes, mapLink, recipes, type MockDay, type MockDish, type MockEntry, type MockKind } from "./plan.mocks";

const KIND_ICON: Record<MockKind, ReactNode> = {
  cook: <CookingPot className="size-4" aria-hidden />,
  eatOut: <UtensilsCrossed className="size-4" aria-hidden />,
  note: <StickyNote className="size-4" aria-hidden />,
};
const KIND_LABEL: Record<MockKind, string> = { cook: "Cook", eatOut: "Eat out", note: "Note" };

export type ViewState = "ready" | "loading" | "error" | "empty";

function Header({ right }: { right?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Plan</h1>
        <div className="flex items-center gap-1">
          <IconButton aria-label="Previous week">
            <ChevronLeft className="size-5" aria-hidden />
          </IconButton>
          <Button variant="secondary" size="sm">
            This week
          </Button>
          <IconButton aria-label="Next week">
            <ChevronRight className="size-5" aria-hidden />
          </IconButton>
          {right}
        </div>
      </div>
      <p className="font-medium">30 Nov – 6 Dec</p>
    </div>
  );
}

function EntryRow({ e }: { e: MockEntry }) {
  return (
    <div className="my-1 flex min-h-11 items-center gap-2 rounded-md border border-line bg-raised px-2 py-1">
      <span className="text-muted" title={KIND_LABEL[e.kind]}>
        {KIND_ICON[e.kind]}
      </span>
      <span className="sr-only">{KIND_LABEL[e.kind]}:</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={cn("truncate text-sm", e.kind === "note" && "italic")}>{e.name}</span>
        {e.place && (
          <span className="flex items-center gap-1 truncate text-xs text-muted">
            <MapPin className="size-3" aria-hidden />
            {e.place}
          </span>
        )}
      </span>
      <IconButton aria-label={`Actions for ${e.name}`} className="!size-9">
        <Ellipsis className="size-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function DayCard({ d }: { d: MockDay }) {
  const kind = dayKind(d.entries);
  const meals = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
  return (
    <li className={cn("rounded-lg border border-line bg-raised p-3", d.today && "border-accent ring-1 ring-accent")}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className="flex flex-wrap items-center gap-2 font-semibold">
          {d.label}
          {d.today && <span className="rounded bg-accent px-1.5 py-0.5 text-xs text-accent-contrast">Today</span>}
          {kind && <Badge tone={kind === "Mixed" ? "accent" : "neutral"}>{kind}</Badge>}
        </h2>
        <Button variant="ghost" size="sm" className="min-h-11" aria-label={`Add to ${d.label}`}>
          <Plus className="size-4" aria-hidden /> Add
        </Button>
      </div>
      {meals.map((m) => {
        const list = d.entries.filter((e) => e.meal === m);
        if (!list.length) return null;
        return (
          <section key={m} aria-label={m} className="mt-2">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted">{m}</h3>
            {list.map((e) => (
              <EntryRow key={e.id} e={e} />
            ))}
          </section>
        );
      })}
      {!d.entries.length && <p className="text-sm text-muted">Nothing planned.</p>}
    </li>
  );
}

/** The week list on a phone, with Cook / Eat out / Mixed badges and entry icons. */
export function WeekList({ days, state = "ready" }: { days: MockDay[]; state?: ViewState }) {
  if (state === "loading") return <Skeleton className="h-96" />;
  if (state === "error")
    return (
      <p role="alert" className="text-danger">
        Could not load your plan. <button className="min-h-11 underline">Try again</button>
      </p>
    );
  const shown = state === "empty" ? days.map((d) => ({ ...d, entries: [] })) : days;
  return (
    <div className="flex flex-col gap-3">
      {state === "empty" && <p className="text-muted">Nothing planned this week. Use Add on any day.</p>}
      <ul className="flex flex-col gap-3">
        {shown.map((d) => (
          <DayCard key={d.date} d={d} />
        ))}
      </ul>
    </div>
  );
}

export function WeekScreen({ days, state }: { days: MockDay[]; state?: ViewState }) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <Header
        right={
          <IconButton aria-label="Plan actions">
            <Ellipsis className="size-5" aria-hidden />
          </IconButton>
        }
      />
      <WeekList days={days} state={state} />
    </div>
  );
}

/* ---------- Eat-out list ---------- */

function DishRow({ d, pick }: { d: MockDish; pick?: boolean }) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-b border-line py-2 last:border-b-0">
      <UtensilsCrossed className="size-5 shrink-0 text-muted" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{d.name}</span>
        {(d.place || d.location) && (
          <span className="truncate text-sm text-muted">{[d.place, d.location].filter(Boolean).join(" · ")}</span>
        )}
        {d.note && <span className="truncate text-xs text-muted">{d.note}</span>}
      </div>
      {pick ? (
        <Button size="sm">Add</Button>
      ) : (
        <>
          {(d.place || d.location) && (
            <a
              href={mapLink(d)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm text-accent underline-offset-2 hover:underline"
            >
              <MapPin className="size-4" aria-hidden /> Map
            </a>
          )}
          <IconButton aria-label={`Actions for ${d.name}`}>
            <Ellipsis className="size-4" aria-hidden />
          </IconButton>
        </>
      )}
    </li>
  );
}

export function EatOutList({ items, state = "ready", pick }: { items: MockDish[]; state?: ViewState; pick?: boolean }) {
  if (state === "loading")
    return (
      <div className="flex flex-col gap-2" aria-busy>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    );
  if (state === "error")
    return (
      <p role="alert" className="text-danger">
        Could not load your eat-out list. <button className="min-h-11 underline">Try again</button>
      </p>
    );
  if (state === "empty" || !items.length)
    return (
      <EmptyState icon={<UtensilsCrossed className="size-10" />} title="No eat-out dishes yet" action={<Button>New dish</Button>}>
        Save dishes you like to get out, with where to find them.
      </EmptyState>
    );
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted" aria-hidden />
        <Input aria-label="Search eat-out dishes" placeholder="Search dishes or places" className="pl-9" />
      </div>
      <ul>
        {items.map((d) => (
          <DishRow key={d.id} d={d} pick={pick} />
        ))}
      </ul>
    </div>
  );
}

/** Option A: the eat-out list is a tab on the Plan screen. */
export function PlanTabsScreen({ tab, days, items, state }: { tab: "week" | "eatOut"; days: MockDay[]; items: MockDish[]; state?: ViewState }) {
  return (
    <div className="flex flex-col gap-4 p-4">
      <Header />
      <Tabs defaultValue={tab}>
        <TabsList aria-label="Plan views">
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="eatOut">Eat out</TabsTrigger>
        </TabsList>
        <TabsContent value="week" className="pt-3">
          <WeekList days={days} />
        </TabsContent>
        <TabsContent value="eatOut" className="flex flex-col gap-3 pt-3">
          <div className="flex justify-end">
            <Button size="sm">
              <Plus className="size-4" aria-hidden /> New dish
            </Button>
          </div>
          <EatOutList items={items} state={state} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** A static bottom sheet frame, so the mockup shows the sheet without opening an overlay. */
function SheetFrame({ title, children, behind }: { title: string; children: ReactNode; behind?: ReactNode }) {
  return (
    <div className="relative min-h-[780px] overflow-hidden">
      <div aria-hidden className="pointer-events-none opacity-40">
        {behind}
      </div>
      <div className="absolute inset-0 bg-scrim" aria-hidden />
      <section
        role="dialog"
        aria-label={title}
        className="absolute inset-x-0 bottom-0 flex max-h-[85%] flex-col gap-3 overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 shadow-lg"
      >
        <div className="mx-auto h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <h2 className="text-lg font-semibold">{title}</h2>
        {children}
      </section>
    </div>
  );
}

/** Option B: the eat-out list opens as a sheet from the Plan actions menu. */
export function EatOutSheetScreen({ days, items, state }: { days: MockDay[]; items: MockDish[]; state?: ViewState }) {
  return (
    <SheetFrame title="Eat-out list" behind={<WeekScreen days={days} />}>
      <div className="flex justify-end">
        <Button size="sm">
          <Plus className="size-4" aria-hidden /> New dish
        </Button>
      </div>
      <EatOutList items={items} state={state} />
    </SheetFrame>
  );
}

export function NewDishForm() {
  return (
    <SheetFrame title="New eat-out dish">
      <Field label="Dish">
        <Input placeholder="Beef pho" />
      </Field>
      <Field label="Place" hint="Optional">
        <Input placeholder="Pho Corner" />
      </Field>
      <Field label="Location" hint="Optional. An address or a map link.">
        <Input placeholder="12 Market St" />
      </Field>
      <Field label="Note" hint="Optional">
        <Input placeholder="Ask for extra herbs" />
      </Field>
      <Button>Save dish</Button>
    </SheetFrame>
  );
}

/* ---------- Add sheet ---------- */

const MEALS = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;

function MealPicker({ value }: { value: (typeof MEALS)[number] }) {
  return (
    <div role="radiogroup" aria-label="Meal" className="flex flex-wrap gap-2">
      {MEALS.map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={m === value}
          className={cn("min-h-11 rounded-full border border-line px-4 text-sm", m === value ? "bg-accent text-accent-contrast" : "bg-raised")}
        >
          {m}
        </button>
      ))}
    </div>
  );
}

function RecipePick() {
  return (
    <div className="flex flex-col gap-2">
      <Input aria-label="Search recipes" placeholder="Search recipes" />
      <ul>
        {recipes.map((r) => (
          <li key={r} className="flex min-h-12 items-center justify-between gap-2 border-b border-line last:border-b-0">
            <span className="flex items-center gap-2">
              <CookingPot className="size-4 text-muted" aria-hidden />
              {r}
            </span>
            <Button size="sm" variant="secondary">
              Add
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="ghost">Surprise me</Button>
    </div>
  );
}

function EatOutPick() {
  return (
    <div className="flex flex-col gap-2">
      <EatOutList items={allDishes} pick />
      <Button variant="secondary">
        <Plus className="size-4" aria-hidden /> New dish
      </Button>
    </div>
  );
}

function NotePick() {
  return (
    <div className="flex flex-col gap-3">
      <Field label="Note">
        <Input placeholder="Leftovers" />
      </Field>
      <Button>Add note</Button>
    </div>
  );
}

/** Option A: Cook / Eat out / Note as tabs inside the Add sheet. */
export function AddSheetTabs({ tab, days }: { tab: MockKind; days: MockDay[] }) {
  return (
    <SheetFrame title="Add to Tuesday 1 Dec" behind={<WeekScreen days={days} />}>
      <MealPicker value="Dinner" />
      <Tabs defaultValue={tab}>
        <TabsList aria-label="What kind of meal">
          <TabsTrigger value="cook">Cook</TabsTrigger>
          <TabsTrigger value="eatOut">Eat out</TabsTrigger>
          <TabsTrigger value="note">Note</TabsTrigger>
        </TabsList>
        <TabsContent value="cook" className="pt-3">
          <RecipePick />
        </TabsContent>
        <TabsContent value="eatOut" className="pt-3">
          <EatOutPick />
        </TabsContent>
        <TabsContent value="note" className="pt-3">
          <NotePick />
        </TabsContent>
      </Tabs>
    </SheetFrame>
  );
}

/** Option B: first choose Cook or Eat out with two big buttons, then pick. */
export function AddSheetTwoStep({ step, days }: { step: "choose" | MockKind; days: MockDay[] }) {
  return (
    <SheetFrame title="Add to Tuesday 1 Dec" behind={<WeekScreen days={days} />}>
      <MealPicker value="Dinner" />
      {step === "choose" ? (
        <div className="grid grid-cols-2 gap-3">
          <button className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border border-line bg-raised text-base font-medium hover:bg-sunken">
            <CookingPot className="size-8" aria-hidden /> Cook
          </button>
          <button className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-lg border border-line bg-raised text-base font-medium hover:bg-sunken">
            <UtensilsCrossed className="size-8" aria-hidden /> Eat out
          </button>
          <button className="col-span-2 min-h-11 rounded-md text-sm text-muted underline">Add a note instead</button>
        </div>
      ) : (
        <>
          <Button variant="ghost" size="sm" className="self-start">
            <ChevronLeft className="size-4" aria-hidden /> {KIND_LABEL[step]}
          </Button>
          {step === "cook" ? <RecipePick /> : step === "eatOut" ? <EatOutPick /> : <NotePick />}
        </>
      )}
    </SheetFrame>
  );
}

/* ---------- Reminder ---------- */

export function ReminderSettings({ enabled, time = "20:00", deviceOn = true }: { enabled: boolean; time?: string; deviceOn?: boolean }) {
  return (
    <div className="flex max-w-xl flex-col gap-4 p-4">
      <h2 className="text-lg font-semibold">Notifications</h2>
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span>New Snaps and Reactions, on this device</span>
        <Switch checked={deviceOn} />
      </label>
      <div className="flex flex-col gap-3 rounded-lg border border-line bg-raised p-3">
        <label className="flex min-h-11 items-center justify-between gap-3">
          <span className="flex flex-col">
            <span className="font-medium">Tomorrow&apos;s meals</span>
            <span className="text-sm text-muted">A reminder each evening with what&apos;s planned for tomorrow.</span>
          </span>
          <Switch checked={enabled} />
        </label>
        {enabled && (
          <Field label="Remind me at" hint="Your time zone: Asia/Ho_Chi_Minh">
            <Input type="time" defaultValue={time} className="max-w-40" />
          </Field>
        )}
        {enabled && !deviceOn && (
          <p className="text-sm text-muted">Turn on notifications on this device to get the reminder here.</p>
        )}
      </div>
    </div>
  );
}

/** What the system notification would look like. */
export function NotificationPreview({ lines }: { lines: string[] }) {
  return (
    <div className="flex min-h-[400px] items-start justify-center bg-sunken p-6">
      <div className="flex w-full max-w-sm gap-3 rounded-2xl border border-line bg-raised p-3 shadow-md">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-contrast">
          <Bell className="size-5" aria-hidden />
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="text-xs text-muted">Meally · now</span>
          <span className="font-semibold">Tomorrow, Tuesday</span>
          {lines.map((l) => (
            <span key={l} className="truncate text-sm">
              {l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
