import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ProjectData } from '../../types/project';
import {
  ComplianceCheckItem,
  evaluateCivilDefenseCompliance,
  runUaqComplianceAudit,
} from '../../utils/calculations';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
}

export const UaqComplianceAuditPanel: React.FC<Props> = ({ project }) => {
  const { isEn, tr } = useLanguage();
  const [viewMode, setViewMode] = useState<'gaps' | 'all'>('gaps');
  const [lastCheckedAt, setLastCheckedAt] = useState<string>(() =>
    new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-AE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );
  const [pulseFeedback, setPulseFeedback] = useState(false);

  const coreCompliance = useMemo(() => evaluateCivilDefenseCompliance(project), [project]);
  const audit = useMemo(() => runUaqComplianceAudit(project), [project]);

  const displayedItems: ComplianceCheckItem[] =
    viewMode === 'gaps' ? audit.gaps : audit.checks;

  const handleRunManualCheck = () => {
    setLastCheckedAt(
      new Date().toLocaleTimeString(isEn ? 'en-US' : 'ar-AE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setPulseFeedback(true);
    setTimeout(() => setPulseFeedback(false), 450);
  };

  // Overall status combines core compliance (cameras + 90-day storage) and zero critical audit failures
  const overallCompliant = coreCompliance.isCompliant && audit.isCompliant;

  return (
    <div
      className={`mt-5 rounded-lg border bg-white overflow-hidden transition-colors ${
        pulseFeedback
          ? 'border-blue-500'
          : overallCompliant
          ? 'border-emerald-200'
          : 'border-red-200'
      }`}
    >
      {/* Top Status & Action Header */}
      <div
        className={`px-4 py-3.5 border-b flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
          overallCompliant
            ? 'bg-emerald-50/60 border-emerald-200'
            : 'bg-red-50/50 border-red-200'
        }`}
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-slate-700 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900">
              {tr(
                'أداة فحص التوافق التلقائي — معايير الدفاع المدني (أم القيوين)',
                'Automatic Compliance Audit — UAQ Civil Defense Standards'
              )}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
            <span>
              {tr('حالة التوافق:', 'Status:')}{' '}
              <strong className={overallCompliant ? 'text-emerald-800' : 'text-red-800'}>
                {overallCompliant ? tr('مطابق', 'Compliant') : tr('غير مطابق', 'Non-Compliant')}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {tr('اجتاز', 'Passed')} <strong>{audit.passedCount}</strong>{' '}
              {tr('من', 'of')} <strong>{audit.totalChecks}</strong>{' '}
              {tr('معيار', 'checks')}
            </span>
            {audit.criticalCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-red-700 font-semibold">
                  {audit.criticalCount} {tr('ثغرة حرجة', 'critical gaps')}
                </span>
              </>
            )}
            {audit.warningCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 font-semibold">
                  {audit.warningCount} {tr('تنبيه للمراجعة', 'warnings')}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="text-slate-500">
              {tr('آخر فحص:', 'Last check:')} {lastCheckedAt}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md border bg-white text-xs font-extrabold whitespace-nowrap ${
              overallCompliant
                ? 'border-emerald-300 text-emerald-700'
                : 'border-red-300 text-red-700'
            }`}
          >
            {overallCompliant ? (
              <ShieldCheck className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            <span>
              {overallCompliant ? tr('مطابق', 'Compliant') : tr('غير مطابق', 'Non-Compliant')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleRunManualCheck}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${pulseFeedback ? 'animate-spin' : ''}`} />
            {tr('إعادة فحص التوافق', 'Re-run Audit')}
          </button>
        </div>
      </div>

      {/* Filter Bar & Core Quick Summary */}
      <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md text-xs">
          <button
            type="button"
            onClick={() => setViewMode('gaps')}
            className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              viewMode === 'gaps'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tr(
              `الثغرات والمتطلبات المفقودة (${audit.gaps.length})`,
              `Gaps & Missing Requirements (${audit.gaps.length})`
            )}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              viewMode === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tr(`كافة المعايير (${audit.totalChecks})`, `All Checks (${audit.totalChecks})`)}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 tabular-nums">
          <span>
            {tr('الكاميرات:', 'Cameras:')}{' '}
            <strong>{coreCompliance.completeCamerasCount}/{coreCompliance.totalCameras}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tr('القنوات:', 'Channels:')} <strong>{audit.totalRecorderChannels} CH</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tr('التخزين:', 'Storage:')} <strong>{coreCompliance.installedTb} TB</strong> / {coreCompliance.required90Tb} TB
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tr('المخططات:', 'Drawings:')} <strong>{audit.placedDrawingCameras}</strong> {tr('كاميرا', 'cams')}
          </span>
        </div>
      </div>

      {/* Findings List */}
      <div className="divide-y divide-slate-100">
        {displayedItems.length === 0 ? (
          <div className="px-5 py-6 flex items-center justify-center gap-2.5 text-sm font-semibold text-emerald-700 bg-white">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {tr(
                'لا توجد ثغرات أو متطلبات مفقودة — المشروع مستوفٍ لكافة معايير الدفاع المدني و I CAM في أم القيوين.',
                'No gaps or missing requirements — this project meets all UAQ Civil Defense & I CAM standards.'
              )}
            </span>
          </div>
        ) : (
          displayedItems.map((item) => {
            const isCritical = item.status === 'critical';
            const isWarning = item.status === 'warning';

            return (
              <div
                key={item.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="mt-0.5 shrink-0">
                    {isCritical ? (
                      <XCircle className="w-4 h-4 text-red-600" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold text-slate-900">{item.title}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{item.category}</span>
                    </div>
                    <div className="text-xs text-slate-700 tabular-nums">{item.detail}</div>
                    <div className="text-[11px] text-slate-500">
                      {tr('المعيار:', 'Requirement:')} {item.requirement}
                    </div>
                  </div>
                </div>

                <div
                  className={`text-xs font-bold whitespace-nowrap shrink-0 self-start sm:self-center ${
                    isCritical
                      ? 'text-red-700'
                      : isWarning
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                  }`}
                >
                  {isCritical
                    ? tr('ثغرة حرجة', 'Critical Gap')
                    : isWarning
                    ? tr('متطلب ناقص / تنبيه', 'Warning')
                    : tr('مستوفٍ', 'Passed')}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
