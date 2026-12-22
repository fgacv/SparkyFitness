import { useState } from 'react';
import { AlertTriangle, ChevronDown, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type {
  CaffeineActiveResponse,
  CaffeineDoseApi,
} from '@workspace/shared';
import { Button } from '@/components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import ConfirmationDialog from '@/components/ui/ConfirmationDialog';
import { Progress } from '@/components/ui/progress';
import { useActiveUser } from '@/contexts/ActiveUserContext';
import { useDeleteFoodEntryMutation } from '@/hooks/Diary/useFoodEntries';
import { useKineticsClock } from '@/hooks/useKineticsClock';
import { formatRelativeDateTime } from '@/utils/kineticsTime';

/** The day's total intake, with progress against the daily limit when set. */
export const CaffeineDailyIntake = ({
  intake,
}: {
  intake: NonNullable<CaffeineActiveResponse['daily_intake']>;
}) => {
  const { t } = useTranslation();
  const { total_mg, count, limit_mg } = intake;
  const total = Math.round(total_mg);
  const limit = limit_mg !== null && limit_mg > 0 ? limit_mg : null;
  const overBy = limit === null ? 0 : total_mg - limit;
  const progressText =
    limit === null
      ? ''
      : t('diary.caffeine.ofLimit', {
          defaultValue: '{{total}} of {{limit}} mg daily limit',
          total,
          limit,
        });

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-xs text-muted-foreground">
          {t('diary.caffeine.dailyIntake', 'Intake on this day')}
        </span>
        <span className="text-sm">
          <span className="font-bold">{total} mg</span>
          <span className="text-muted-foreground">
            {' · '}
            {t('diary.caffeine.intakeCount', {
              count,
              defaultValue: '{{count}} intakes',
              defaultValue_one: '{{count}} intake',
            })}
          </span>
        </span>
      </div>
      {limit !== null && (
        <>
          <Progress
            value={Math.min(100, (total_mg / limit) * 100)}
            aria-label={t(
              'diary.caffeine.limitProgress',
              'Caffeine against daily limit'
            )}
            aria-valuenow={Math.round(Math.min(total_mg, limit))}
            aria-valuemax={limit}
            aria-valuetext={progressText}
            className={`h-2 ${overBy > 0 ? '[&>div]:bg-red-600' : '[&>div]:bg-amber-600'}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-[11px] text-muted-foreground">
            <span>{progressText}</span>
            {overBy > 0 && (
              <span className="flex items-center gap-1 font-medium text-red-600 dark:text-red-400">
                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                {t('diary.caffeine.overLimit', {
                  defaultValue: 'Over limit by {{amount}} mg',
                  amount: Math.round(overBy),
                })}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
};

/** Where a synced dose was read from; null when the source is not one we know. */
const syncSourceName = (source: string | null | undefined) => {
  if (source === 'healthkit') return 'Apple Health';
  if (source === 'health_connect') return 'Health Connect';
  return null;
};

/** The doses taken on the viewed day; synced ones can be deleted here. */
export const CaffeineDayList = ({
  doses,
  viewedDate,
}: {
  doses: CaffeineDoseApi[];
  viewedDate: string;
}) => {
  const { t } = useTranslation();
  const clock = useKineticsClock();
  const { hasWritePermission } = useActiveUser();
  const canEdit = hasWritePermission('diary');
  const { mutate: deleteEntry, isPending } = useDeleteFoodEntryMutation();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<CaffeineDoseApi | null>(null);

  const rows = doses
    .filter((dose) => dose.entry_date === viewedDate)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const total = Math.round(rows.reduce((sum, dose) => sum + dose.mg, 0));

  const timeOf = (dose: CaffeineDoseApi) =>
    formatRelativeDateTime(dose.at, viewedDate, clock, {
      yesterday: t('common.yesterday', 'Yesterday'),
      tomorrow: t('common.tomorrow', 'Tomorrow'),
    });

  // A synced dose's stored name is a generated placeholder, not a drink.
  const nameOf = (dose: CaffeineDoseApi) =>
    dose.kind === 'health_sync'
      ? t('diary.caffeine.syncedDoseName', 'Caffeine')
      : dose.name || t('diary.caffeineCard.dose', 'Dose');

  const originOf = (dose: CaffeineDoseApi) => {
    if (dose.kind === 'health_sync') return syncSourceName(dose.source);
    if (dose.kind === 'food') {
      return t('diary.caffeine.originFood', 'Food diary');
    }
    if (dose.kind === 'supplement') {
      return t('diary.caffeine.originSupplement', 'Supplement');
    }
    return null;
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="border-t pt-2">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 rounded text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span>{t('diary.caffeine.dayList', 'Caffeine on this day')}</span>
        <span className="flex items-center gap-1 text-muted-foreground">
          {t('diary.caffeine.dayTotal', {
            defaultValue: 'Total {{total}} mg',
            total,
          })}
          <ChevronDown
            className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        {rows.length === 0 ? (
          <p className="pt-2 text-xs text-muted-foreground">
            {t('diary.caffeine.empty', 'No caffeine logged for this day.')}
          </p>
        ) : (
          <ul className="pt-1 divide-y">
            {rows.map((dose, idx) => {
              const origin = originOf(dose);
              return (
                <li
                  key={dose.entry_id ?? `${dose.at}-${idx}`}
                  className="flex min-h-9 items-center gap-2 py-1 text-xs"
                >
                  <span className="w-16 shrink-0 tabular-nums">
                    {timeOf(dose)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {nameOf(dose)}
                    </span>
                    <span className="block text-[10px] text-muted-foreground">
                      {[
                        origin,
                        dose.is_estimated
                          ? t('diary.caffeine.estimatedTime', 'Estimated time')
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {Math.round(dose.mg)} mg
                  </span>
                  {/* Only synced samples: the rest are managed where logged. */}
                  <span className="w-8 shrink-0">
                    {canEdit &&
                      dose.kind === 'health_sync' &&
                      dose.entry_id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={isPending}
                          onClick={() => setPending(dose)}
                          aria-label={t('diary.caffeine.deleteDose', {
                            defaultValue: 'Delete {{amount}} mg at {{time}}',
                            amount: Math.round(dose.mg),
                            time: timeOf(dose),
                          })}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </Button>
                      )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CollapsibleContent>
      <ConfirmationDialog
        open={pending !== null}
        onOpenChange={(next) => {
          if (!next) setPending(null);
        }}
        onConfirm={() => {
          if (pending?.entry_id) deleteEntry(pending.entry_id);
          setPending(null);
        }}
        variant="destructive"
        confirmLabel={t('common.delete', 'Delete')}
        title={t('diary.caffeine.deleteTitle', 'Delete caffeine entry?')}
        description={
          pending
            ? t('diary.caffeine.deleteDescription', {
                defaultValue:
                  '{{amount}} mg at {{time}} will be deleted. It will come back on the next sync if it still exists in {{app}}.',
                amount: Math.round(pending.mg),
                time: timeOf(pending),
                app: syncSourceName(pending.source) ?? 'Apple Health',
              })
            : ''
        }
      />
    </Collapsible>
  );
};
