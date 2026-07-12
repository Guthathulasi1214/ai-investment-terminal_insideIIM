import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAnalysisStore } from '../store/analysisStore';
import { SearchForm } from '../components/search/SearchForm';
import { StepTracker } from '../components/tracker/StepTracker';
import { VerdictCard } from '../components/report/VerdictCard';
import { FinancialCards } from '../components/report/FinancialCards';
import { NewsCards } from '../components/report/NewsCards';
import { CompetitorTable } from '../components/report/CompetitorTable';
import { SentimentPanel } from '../components/report/SentimentPanel';
import { RiskPanel } from '../components/report/RiskPanel';
import { ProsCons } from '../components/report/ProsCons';
import { ConfidenceBreakdownPanel } from '../components/report/ConfidenceBreakdownPanel';
import { FullReportAccordion } from '../components/report/FullReportAccordion';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { ValuationPanel } from '../components/report/ValuationPanel';
import { ManagementPanel } from '../components/report/ManagementPanel';
import { MacroPanel } from '../components/report/MacroPanel';
import { ResearchTimeline } from '../components/report/ResearchTimeline';
import { ExecutionStatsCard } from '../components/report/ExecutionStatsCard';

export function DashboardPage() {
  const { status, result, reset } = useAnalysisStore();
  const reportRef = useRef<HTMLDivElement>(null);

  // scroll to report when analysis finishes
  useEffect(() => {
    if (status === 'complete' && reportRef.current) {
      setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    }
  }, [status]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Persistent search bar */}
      <div className="mb-6 flex items-center gap-3">
        {status !== 'analyzing' && (
          <button
            onClick={reset}
            className="p-2 rounded bg-slate-800 border border-slate-700 text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition-colors flex-shrink-0"
            title="New search"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
        <div className="flex-1">
          <SearchForm />
        </div>
      </div>

      {status === 'error' && <ErrorBanner />}

      {/* Step tracker — shown while analyzing, AND shown at top of report for the completion banner */}
      {(status === 'analyzing' || status === 'complete') && (
        <div className={`${status === 'analyzing' ? 'flex justify-center mt-12' : 'mb-6'}`}>
          <StepTracker />
        </div>
      )}

      {status === 'clarification_needed' && result?.companyProfile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="terminal-card p-8 max-w-lg mx-auto text-center mt-12"
        >
          <div className="w-12 h-12 rounded bg-warning-500/10 border border-warning-500/20 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6 text-warning-500" />
          </div>
          <h2 className="text-lg font-bold text-slate-100 mb-2">Ticker Clarification Required</h2>
          <p className="text-sm text-slate-400 leading-relaxed mb-6">
            {result.companyProfile.clarificationNeeded ??
              'The requested asset could not be uniquely identified. Please specify the exact ticker (e.g., AAPL).'}
          </p>
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-500 text-white rounded text-sm font-semibold transition-colors shadow-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </motion.div>
      )}

      {status === 'complete' && result?.finalReport && (
        <motion.div ref={reportRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <VerdictCard
            recommendation={result.investmentDecision!.recommendation}
            investmentScore={result.finalReport.investmentScore}
            confidenceScore={result.finalReport.confidenceScore}
            investmentHorizon={result.investmentDecision!.investmentHorizon}
            riskCategory={result.investmentDecision!.riskCategory}
            companyName={result.companyProfile!.canonicalName}
            ticker={result.companyProfile!.ticker ?? null}
          />

          <ProsCons
            pros={result.finalReport.pros}
            cons={result.finalReport.cons}
            monitoringItems={result.finalReport.monitoringItems}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {result.financialMetrics  && <FinancialCards metrics={result.financialMetrics} />}
            {result.newsAnalysis      && <NewsCards analysis={result.newsAnalysis} />}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {result.competitivePosition && <CompetitorTable position={result.competitivePosition} />}
            {result.sentimentAnalysis   && <SentimentPanel sentiment={result.sentimentAnalysis} />}
          </div>

          {result.riskAssessment && <RiskPanel assessment={result.riskAssessment} />}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {result.managementQuality && <ManagementPanel management={result.managementQuality} />}
            {result.macroFactors      && <MacroPanel macro={result.macroFactors} />}
          </div>

          {result.valuationMetrics && <ValuationPanel metrics={result.valuationMetrics} />}

          {result.confidenceBreakdown && (
            <ConfidenceBreakdownPanel
              breakdown={result.confidenceBreakdown}
              explanation={result.finalReport.confidenceExplanation}
            />
          )}

          {/* Execution performance summary */}
          <ExecutionStatsCard />

          <FullReportAccordion report={result.finalReport} />

          {result.researchTimeline && result.researchTimeline.length > 0 && (
            <ResearchTimeline events={result.researchTimeline} />
          )}
        </motion.div>
      )}
    </div>
  );
}
