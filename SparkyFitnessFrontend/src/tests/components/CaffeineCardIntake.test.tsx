import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CaffeineActiveResponse } from '@workspace/shared';
import { CaffeineCard } from '@/pages/Diary/CaffeineCard';
import { useActiveCaffeineQuery } from '@/hooks/Diary/useCaffeineKinetics';
import { removeFoodEntry } from '@/api/Diary/foodEntryService';
import { caffeineKeys, dailyProgressKeys } from '@/api/keys/diary';
import { diaryReportKeys } from '@/api/keys/diary';
import { reportKeys } from '@/api/keys/reports';

jest.mock('@/hooks/Diary/useCaffeineKinetics', () => ({
  useActiveCaffeineQuery: jest.fn(),
}));
jest.mock('@/api/Diary/foodEntryService', () => ({
  removeFoodEntry: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/contexts/ThemeContext', () => ({
  useTheme: () => ({ resolvedTheme: 'light' }),
}));

let mockTimeFormat = 'HH:mm';
jest.mock('@/contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    timezone: 'UTC',
    timeFormat: mockTimeFormat,
    language: 'en',
  }),
}));

let mockCanEdit = true;
jest.mock('@/contexts/ActiveUserContext', () => ({
  useActiveUser: () => ({ hasWritePermission: () => mockCanEdit }),
}));

jest.mock('recharts', () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="caffeine-chart">{children}</div>
  ),
  AreaChart: () => null,
  Area: () => null,
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  ReferenceLine: () => null,
  ReferenceDot: () => null,
}));

const mockQuery = useActiveCaffeineQuery as jest.MockedFunction<
  typeof useActiveCaffeineQuery
>;

type Dose = CaffeineActiveResponse['doses'][number];

const DAY = '2026-09-05';

const synced = (time: string, mg: number, id: string): Dose => ({
  at: `${DAY}T${time}:00.000Z`,
  mg,
  name: 'Apple Health food',
  kind: 'health_sync',
  source: 'healthkit',
  entry_id: id,
  entry_date: DAY,
});

const yesterday: Dose = {
  at: '2026-09-04T20:00:00.000Z',
  mg: 90,
  name: 'Evening Espresso',
  kind: 'food',
  source: null,
  entry_id: 'old',
  entry_date: '2026-09-04',
};

const two = [synced('08:00', 166, 'a'), synced('13:30', 166, 'b')];
const latte: Dose = {
  at: `${DAY}T15:00:00.000Z`,
  mg: 80,
  name: 'Latte',
  kind: 'food',
  source: null,
  entry_id: 'c',
  entry_date: DAY,
};

const response = (
  doses: Dose[],
  extra: Partial<CaffeineActiveResponse> = {}
): CaffeineActiveResponse => ({
  half_life_hours: 5,
  target_bedtime: '22:30',
  bedtime_at: `${DAY}T22:30:00.000Z`,
  doses,
  active_mg_now: 0,
  at_bedtime_mg: 18,
  latest_safe_dose_time: null,
  cutoff_state: 'anytime',
  bedtime_headroom_mg: 82,
  cutoff_dose_mg: 200,
  threshold_mg: 100,
  has_estimated_times: false,
  ...extra,
});

const intake = (
  total_mg: number,
  count: number,
  limit_mg: number | null = 400
) => ({ daily_intake: { total_mg, count, limit_mg } });

const show = (data: CaffeineActiveResponse, date = DAY) => {
  mockQuery.mockReturnValue({ data, isLoading: false } as never);
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const view = render(
    <QueryClientProvider client={client}>
      <CaffeineCard date={date} />
    </QueryClientProvider>
  );
  return { ...view, invalidate };
};

const openList = () =>
  fireEvent.click(screen.getByRole('button', { name: /Caffeine on this day/ }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.setSystemTime(new Date(`${DAY}T18:00:00.000Z`));
  mockTimeFormat = 'HH:mm';
  mockCanEdit = true;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('CaffeineCard daily intake and day list', () => {
  it('lists the synced doses with total, count, limit and origin', () => {
    show(response(two, intake(332, 2)));

    expect(screen.getByText('332 mg')).toBeInTheDocument();
    expect(screen.getByText(/2 intakes/)).toBeInTheDocument();
    expect(screen.getByText('332 of 400 mg daily limit')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '332'
    );
    expect(screen.queryByText(/Over limit/)).not.toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();

    openList();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Total 332 mg')).toBeInTheDocument();
    expect(screen.getAllByText('166 mg')).toHaveLength(2);
    expect(screen.getAllByText('Apple Health')).toHaveLength(2);
    expect(screen.getAllByText('Caffeine')).toHaveLength(2);
    expect(screen.queryByText(/Apple Health food/)).not.toBeInTheDocument();
  });

  it('adds a food dose and flags going over the limit in words', () => {
    show(response([...two, latte], intake(412, 3)));
    openList();

    expect(screen.getByText('412 mg')).toBeInTheDocument();
    expect(screen.getByText(/3 intakes/)).toBeInTheDocument();
    expect(screen.getByText('Total 412 mg')).toBeInTheDocument();
    expect(screen.getByText('Over limit by 12 mg')).toBeInTheDocument();
    expect(screen.getByText('Latte')).toBeInTheDocument();
    expect(screen.getByText('Food diary')).toBeInTheDocument();
  });

  it('labels supplements and estimated times', () => {
    show(
      response([
        {
          ...latte,
          kind: 'supplement',
          name: 'Pre-workout',
          is_estimated: true,
        },
      ])
    );
    openList();

    expect(screen.getByText('Supplement · Estimated time')).toBeInTheDocument();
  });

  it('keeps an earlier day out of the list and total but in the chips', () => {
    show(response([yesterday, ...two], intake(332, 2)));
    openList();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Total 332 mg')).toBeInTheDocument();
    expect(screen.getByText('Earlier Doses (48h)')).toBeInTheDocument();
    expect(screen.getByText('Evening Espresso:')).toBeInTheDocument();
    expect(screen.queryByText('Caffeine:')).not.toBeInTheDocument();
  });

  it('shows the chart and zero intake when only carry-over remains', () => {
    show(response([yesterday], intake(0, 0)));
    openList();

    expect(screen.getByTestId('caffeine-chart')).toBeInTheDocument();
    expect(screen.getByText('0 mg')).toBeInTheDocument();
    expect(screen.getByText(/0 intakes/)).toBeInTheDocument();
    expect(screen.getByText('Total 0 mg')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('keeps the plain empty state when there are no doses at all', () => {
    show(response([], intake(0, 0)));

    expect(
      screen.getByText('No caffeine logged for this day.')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('caffeine-chart')).not.toBeInTheDocument();
  });

  it('renders an older server response as before', () => {
    show(
      response([
        { at: `${DAY}T08:00:00.000Z`, mg: 166, name: 'Apple Health food' },
      ])
    );

    expect(screen.getByText('Recent Doses (48h)')).toBeInTheDocument();
    expect(screen.getByText('Apple Health food:')).toBeInTheDocument();
    expect(screen.queryByText('Intake on this day')).not.toBeInTheDocument();
    expect(screen.queryByText('Caffeine on this day')).not.toBeInTheDocument();
  });

  it('shows no progress bar without a limit', () => {
    show(response(two, intake(332, 2, null)));

    expect(screen.getByText('332 mg')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('offers delete on synced doses only', () => {
    show(response([...two, latte]));
    openList();

    expect(screen.getAllByRole('button', { name: /^Delete/ })).toHaveLength(2);
  });

  it('offers no delete without write permission on the diary', () => {
    mockCanEdit = false;
    show(response(two));
    openList();

    expect(
      screen.queryByRole('button', { name: /^Delete/ })
    ).not.toBeInTheDocument();
  });

  it('deletes after confirmation and refreshes the derived queries', async () => {
    const { invalidate } = show(response(two));
    openList();

    fireEvent.click(
      screen.getByRole('button', { name: 'Delete 166 mg at 08:00' })
    );
    expect(
      screen.getByText(
        /come back on the next sync if it still exists in Apple Health/
      )
    ).toBeInTheDocument();
    expect(removeFoodEntry).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    });

    expect(jest.mocked(removeFoodEntry).mock.calls[0]?.[0]).toBe('a');
    for (const queryKey of [
      caffeineKeys.all,
      dailyProgressKeys.all,
      diaryReportKeys.all,
      reportKeys.all,
    ]) {
      expect(invalidate).toHaveBeenCalledWith({ queryKey });
    }
  });

  it('does not delete when the confirmation is cancelled', () => {
    show(response(two));
    openList();

    fireEvent.click(
      screen.getByRole('button', { name: 'Delete 166 mg at 13:30' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(removeFoodEntry).not.toHaveBeenCalled();
  });

  it.each([
    ['HH:mm', '13:30'],
    ['h:mm A', '1:30 PM'],
  ])('writes times in the %s format', (format, expected) => {
    mockTimeFormat = format;
    show(response(two));
    openList();

    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('lists the viewed day when it is not today', () => {
    jest.setSystemTime(new Date('2027-01-10T12:00:00.000Z'));
    show(response([yesterday, ...two], intake(332, 2)));
    openList();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('08:00')).toBeInTheDocument();
    expect(screen.getByText('Caffeine on this day')).toBeInTheDocument();
  });
});
