import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import { ProjectData } from '../../types/project';
import {
  computeCameraStats,
  computeRecordingDays,
  estimate90DayStorageTb,
  formatHddSummaryLines,
} from '../../utils/calculations';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
}

export const PreviewAnalyticsStrip: React.FC<Props> = ({ project }) => {
  const { isEn, tr } = useLanguage();
  const [expanded, setExpanded] = useState(true);

  const stats = useMemo(() => computeCameraStats(project.cameras), [project.cameras]);
  const hddSummary = useMemo(() => formatHddSummaryLines(project.hdds), [project.hdds]);
  const recordedDays = useMemo(
    () => computeRecordingDays(project.recordingDateFrom, project.recordingDateTo),
    [project.recordingDateFrom, project.recordingDateTo]
  );

  const cameraPieData = useMemo(
    () => [
      { name: tr('داخلي (Indoor)', 'Indoor'), value: stats.indoor, color: '#1d4ed8' },
      { name: tr('خارجي (Outdoor)', 'Outdoor'), value: stats.outdoor, color: '#0f172a' },
    ],
    [stats.indoor, stats.outdoor, tr]
  );

  const storageMetrics = useMemo(() => {
    const installedTb = hddSummary.totalTb;
    const required90Tb = estimate90DayStorageTb(project);
    const utilizationPct =
      installedTb > 0 ? Math.round((required90Tb / installedTb) * 100) : 0;
    const estimatedCapacityDays =
      required90Tb > 0 ? Math.round((installedTb / required90Tb) * 90) : 0;

    const effectiveDays =
      recordedDays !== null && recordedDays > 0 ? recordedDays : estimatedCapacityDays;
    const daysPctOf90 = Math.min(150, Math.round((effectiveDays / 90) * 100));

    let statusLabel = tr('مطابق لمتطلب 90 يوماً', 'Meets 90-Day Requirement');
    let statusColorClass = 'text-emerald-700';
    let barColor = '#16a34a';

    if (installedTb === 0 || stats.total === 0) {
      statusLabel = tr('بانتظار بيانات الكاميرات والأقراص', 'Awaiting camera & HDD data');
      statusColorClass = 'text-slate-500';
      barColor = '#64748b';
    } else if (utilizationPct > 100) {
      statusLabel = tr('السعة أقل من متطلب 90 يوماً', 'Capacity Below 90-Day Req.');
      statusColorClass = 'text-red-700';
      barColor = '#dc2626';
    } else if (utilizationPct > 88) {
      statusLabel = tr('قريب من الحد الأقصى للسعة', 'Near Capacity Limit');
      statusColorClass = 'text-amber-700';
      barColor = '#d97706';
    }

    const chartData = [
      {
        name: tr('السعة المستخدمة (90 يوم)', 'Required (90 Days)'),
        tb: required90Tb,
        fill: barColor,
      },
      {
        name: tr('السعة المركبة (HDD)', 'Installed (HDD)'),
        tb: installedTb,
        fill: '#1d4ed8',
      },
    ];

    return {
      installedTb,
      required90Tb,
      utilizationPct,
      estimatedCapacityDays,
      effectiveDays,
      daysPctOf90,
      statusLabel,
      statusColorClass,
      chartData,
    };
  }, [hddSummary.totalTb, project, recordedDays, stats.total, tr]);

  const indoorPct = stats.total > 0 ? Math.round((stats.indoor / stats.total) * 100) : 0;
  const outdoorPct = stats.total > 0 ? 100 - indoorPct : 0;

  return (
    <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Compact Header Strip */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <BarChart3 className="w-4 h-4 text-slate-500 shrink-0" />
          <span className="font-bold text-slate-900">
            {tr('ملخص توزيع الكاميرات وسعة التخزين', 'Camera Distribution & Storage Summary')}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tr(`الإجمالي ${stats.total} كاميرا`, `Total ${stats.total} Cameras`)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tr(
              `التخزين المركب ${storageMetrics.installedTb} TB`,
              `Installed ${storageMetrics.installedTb} TB`
            )}
          </span>
          <span aria-hidden="true">·</span>
          <span className={`font-semibold ${storageMetrics.statusColorClass}`}>
            {storageMetrics.statusLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>
            {expanded
              ? tr('إخفاء الرسوم', 'Hide Charts')
              : tr('عرض الرسوم', 'Show Charts')}
          </span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expanded && (
        <div
          className={`grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x ${
            isEn ? '' : 'lg:divide-x-reverse'
          } divide-slate-200`}
        >
          {/* Panel 1: Camera Distribution (Indoor vs Outdoor) */}
          <div className="p-4 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-36 h-36 shrink-0" dir="ltr">
              {stats.total > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={cameraPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={38}
                      outerRadius={58}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {cameraPieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => [
                        isEn ? `${val} Cameras` : `${val} كاميرا`,
                        tr('العدد', 'Count'),
                      ]}
                      contentStyle={{
                        fontSize: '12px',
                        borderRadius: '6px',
                        border: '1px solid #e2e8f0',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-full">
                  {tr('لا توجد كاميرات', 'No cameras')}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 w-full space-y-2.5">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {tr('توزيع الكاميرات (داخلي / خارجي)', 'Camera Distribution (Indoor / Outdoor)')}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 font-mono" dir="ltr">
                  {stats.resolutionBreakdownLine}
                </div>
              </div>

              <div className="space-y-2 pt-1 tabular-nums text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1d4ed8] shrink-0" />
                    <span className="text-slate-700 font-medium">
                      {tr('كاميرات داخلية (Indoor)', 'Indoor Cameras')}
                    </span>
                  </div>
                  <div className="font-mono font-bold text-slate-900">
                    {stats.indoor}{' '}
                    <span className="text-slate-500 font-normal">({indoorPct}%)</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#0f172a] shrink-0" />
                    <span className="text-slate-700 font-medium">
                      {tr('كاميرات خارجية (Outdoor)', 'Outdoor Cameras')}
                    </span>
                  </div>
                  <div className="font-mono font-bold text-slate-900">
                    {stats.outdoor}{' '}
                    <span className="text-slate-500 font-normal">({outdoorPct}%)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel 2: Storage Utilization Compared to 90-Day UAQ Requirement */}
          <div className="p-4 flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {tr('استهلاك التخزين مقارنة بمتطلب 90 يوماً', 'Storage Usage vs. 90-Day Requirement')}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {project.fps || '10'} FPS · {project.recordingType || 'CONT'} ·{' '}
                  {tr('تغطية تقديرية', 'Est. Retention')}{' '}
                  <strong className="text-slate-800">
                    {storageMetrics.estimatedCapacityDays} {tr('يوم', 'days')}
                  </strong>
                  {recordedDays !== null && (
                    <>
                      {' '}
                      · {tr('المسجل فعلياً', 'Recorded')}{' '}
                      <strong className="text-slate-800">
                        {recordedDays} {tr('يوم', 'days')}
                      </strong>
                    </>
                  )}
                </div>
              </div>

              <div className={`${isEn ? 'text-right' : 'text-left'} tabular-nums`}>
                <span className={`text-base font-extrabold font-mono ${storageMetrics.statusColorClass}`}>
                  {storageMetrics.utilizationPct}%
                </span>
                <span className={`text-[11px] text-slate-500 ${isEn ? 'ml-1' : 'mr-1'}`}>
                  {tr('مستخدم لـ 90 يوم', 'used for 90d')}
                </span>
              </div>
            </div>

            <div className="h-28 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={storageMetrics.chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 8, bottom: 2 }}
                  barSize={20}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    unit=" TB"
                    domain={[
                      0,
                      Math.max(
                        10,
                        Math.ceil(
                          Math.max(storageMetrics.installedTb, storageMetrics.required90Tb) * 1.15
                        )
                      ),
                    ]}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={136}
                    tick={{ fontSize: 11, fill: '#0f172a', fontWeight: 600 }}
                  />
                  <Tooltip
                    formatter={(val) => [`${val} TB`, tr('السعة', 'Capacity')]}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                    }}
                  />
                  {storageMetrics.required90Tb > 0 && (
                    <ReferenceLine
                      x={storageMetrics.required90Tb}
                      stroke="#64748b"
                      strokeDasharray="3 3"
                    />
                  )}
                  <Bar dataKey="tb" radius={[0, 4, 4, 0]}>
                    {storageMetrics.chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
