/**
 * Admin panel — config editor, discount code generation, stats dashboard.
 *
 * @author Krutik Raythatha
 */
import { useState, useEffect } from 'react';
import { useAdmin } from '../hooks/useAdmin';
import { ApiRequestError } from '../api/client';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import Badge from '../components/Badge';
import PriceDisplay from '../components/PriceDisplay';
import ErrorMessage from '../components/ErrorMessage';

// ── Copy icon ─────────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not available (non-HTTPS in some browsers); fail silently
    }
  };

  return (
    <button
      onClick={handleCopy}
      aria-label="Copy code"
      title={copied ? 'Copied!' : 'Copy to clipboard'}
      className="flex h-6 w-6 items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors"
    >
      {copied ? (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8l4 4 6-7" />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="5" width="9" height="9" rx="1.5" />
          <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" />
        </svg>
      )}
    </button>
  );
}

// ── Config section ─────────────────────────────────────────────────────────────

function ConfigSection() {
  const {
    config,
    isConfigLoading,
    configError,
    updateConfig,
    updateConfigPending,
    updateConfigError,
    updateConfigSuccess,
  } = useAdmin();

  const [nthOrder, setNthOrder] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [nthError, setNthError] = useState('');
  const [pctError, setPctError] = useState('');
  const [savedBadge, setSavedBadge] = useState(false);

  useEffect(() => {
    if (config) {
      setNthOrder(String(config.nthOrder));
      setDiscountPercent(String(config.discountPercent));
    }
  }, [config]);

  useEffect(() => {
    if (updateConfigSuccess) {
      setSavedBadge(true);
      const t = setTimeout(() => setSavedBadge(false), 2000);
      return () => clearTimeout(t);
    }
  }, [updateConfigSuccess]);

  const validateAndSave = async () => {
    let valid = true;
    const nth = parseInt(nthOrder, 10);
    if (!nthOrder || isNaN(nth) || nth < 1) {
      setNthError('Must be a positive whole number (e.g. 5)');
      valid = false;
    } else {
      setNthError('');
    }
    const pct = parseInt(discountPercent, 10);
    if (!discountPercent || isNaN(pct) || pct < 1 || pct > 100) {
      setPctError('Must be between 1 and 100');
      valid = false;
    } else {
      setPctError('');
    }
    if (!valid) return;
    await updateConfig({ nthOrder: nth, discountPercent: pct }).catch(() => {});
  };

  const handleNthChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    setNthOrder(clean);
    if (nthError) setNthError('');
  };

  const handlePctChange = (val: string) => {
    const clean = val.replace(/\D/g, '');
    const num = parseInt(clean, 10);
    if (clean === '' || (num >= 0 && num <= 100)) {
      setDiscountPercent(clean);
      if (pctError) setPctError('');
    }
  };

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Business Configuration</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Controls when discount codes are issued.
          </p>
        </div>
        {savedBadge && <Badge variant="success">Saved</Badge>}
      </div>

      {isConfigLoading ? (
        <div className="flex flex-col gap-3">
          <div className="h-4 w-2/5 rounded bg-zinc-100 animate-pulse" />
          <div className="h-4 w-1/3 rounded bg-zinc-100 animate-pulse" />
        </div>
      ) : configError ? (
        <ErrorMessage
          message={
            configError instanceof ApiRequestError
              ? configError.body
              : 'Failed to load config.'
          }
        />
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
          <Input
            label="Every Nth order gets a discount"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={nthOrder}
            onChange={(e) => handleNthChange(e.target.value)}
            hint="e.g. 5 means every 5th order"
            error={nthError}
            disabled={updateConfigPending}
            className="sm:w-64"
          />
          <Input
            label="Discount percent"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={discountPercent}
            onChange={(e) => handlePctChange(e.target.value)}
            hint="Between 1 and 100"
            error={pctError}
            disabled={updateConfigPending}
            className="sm:w-48"
          />
          <div className="sm:pt-6">
            <Button
              variant="primary"
              size="md"
              loading={updateConfigPending}
              onClick={validateAndSave}
            >
              Save
            </Button>
          </div>
        </div>
      )}

      {updateConfigError && (
        <ErrorMessage
          message={
            updateConfigError instanceof ApiRequestError
              ? updateConfigError.body
              : 'Failed to save config.'
          }
        />
      )}
    </Card>
  );
}

// ── Generate discount section ─────────────────────────────────────────────────

function GenerateDiscountSection() {
  const {
    generateDiscount,
    generateDiscountPending,
    generateDiscountError,
    generatedCode,
    resetGenerateDiscount,
  } = useAdmin();

  const handleGenerate = async () => {
    resetGenerateDiscount();
    await generateDiscount().catch(() => {});
  };

  const isAlreadyGenerated =
    generateDiscountError instanceof ApiRequestError &&
    generateDiscountError.status === 409 &&
    generateDiscountError.body.startsWith('A discount code');

  const isConditionNotMet =
    generateDiscountError instanceof ApiRequestError &&
    generateDiscountError.status === 409 &&
    generateDiscountError.body.startsWith('Condition not met');

  return (
    <Card className="flex flex-col gap-5">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900">Generate Discount Code</h2>
        <p className="text-xs text-zinc-500 mt-0.5">
          Issues a code for the most recent qualifying order. The qualifying interval is
          configured above.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-4 flex-wrap">
          <Button
            variant="primary"
            size="md"
            loading={generateDiscountPending}
            onClick={handleGenerate}
          >
            Generate Code
          </Button>

          {generatedCode && !generateDiscountError && (
            <div className="flex items-center gap-2 animate-fade-in">
              <span className="text-xs text-zinc-500">Generated:</span>
              <Badge variant="neutral" className="font-mono text-xs">
                {generatedCode.code}
              </Badge>
              <CopyButton text={generatedCode.code} />
              <span className="text-xs text-zinc-500">
                ({generatedCode.discountPercent}% off · for order #{generatedCode.createdForOrderNumber})
              </span>
            </div>
          )}
        </div>

        {generateDiscountError && (
          <div className={[
            'rounded-lg border px-4 py-3 text-sm',
            isAlreadyGenerated
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : isConditionNotMet
              ? 'border-zinc-200 bg-zinc-50 text-zinc-700'
              : 'border-red-200 bg-red-50 text-red-700',
          ].join(' ')}>
            {isAlreadyGenerated && <span className="font-medium">Already generated — </span>}
            {isConditionNotMet && <span className="font-medium">Not yet qualifying — </span>}
            {generateDiscountError instanceof ApiRequestError
              ? generateDiscountError.body
              : 'Failed to generate discount code.'}
          </div>
        )}
      </div>
    </Card>
  );
}

// ── Stats section ─────────────────────────────────────────────────────────────

function StatsSection() {
  const { stats, isStatsLoading, statsError } = useAdmin();

  const tiles = stats
    ? [
        { label: 'Total Orders', value: stats.totalOrders.toLocaleString() },
        { label: 'Items Purchased', value: stats.totalItemsPurchased.toLocaleString() },
        { label: 'Total Revenue', value: <PriceDisplay cents={stats.totalRevenue} /> },
        { label: 'Discounts Given', value: <PriceDisplay cents={stats.totalDiscountsGiven} /> },
      ]
    : [];

  return (
    <Card className="flex flex-col gap-6">
      <div>
        <h2 className="text-sm font-semibold text-zinc-900">Stats</h2>
        <p className="text-xs text-zinc-500 mt-0.5">Lifetime store activity.</p>
      </div>

      {isStatsLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border border-zinc-100 p-4">
              <div className="h-3 w-2/3 rounded bg-zinc-100 animate-pulse mb-2" />
              <div className="h-6 w-1/2 rounded bg-zinc-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : statsError ? (
        <ErrorMessage
          message={
            statsError instanceof ApiRequestError
              ? statsError.body
              : 'Failed to load stats.'
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-lg border border-zinc-100 bg-zinc-50 p-4"
              >
                <p className="text-xs text-zinc-500 mb-1">{tile.label}</p>
                <p className="text-lg font-semibold text-zinc-900 tabular-nums">
                  {tile.value}
                </p>
              </div>
            ))}
          </div>

          {stats && stats.discountCodes.length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wide mb-3">
                Discount Codes
              </h3>
              <div className="rounded-lg border border-zinc-100 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50">
                      <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500">
                        Code
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500">
                        % Off
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500">
                        For Order
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500">
                        Status
                      </th>
                      <th className="px-4 py-3 w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {stats.discountCodes.map((dc) => (
                      <tr key={dc.code} className="hover:bg-zinc-50/50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-zinc-900">
                          {dc.code}
                        </td>
                        <td className="px-4 py-3 text-zinc-700">{dc.discountPercent}%</td>
                        <td className="px-4 py-3 text-zinc-700">#{dc.createdForOrderNumber}</td>
                        <td className="px-4 py-3">
                          <Badge variant={dc.isUsed ? 'used' : 'success'}>
                            {dc.isUsed ? 'Used' : 'Active'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          {!dc.isUsed && <CopyButton text={dc.code} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {stats && stats.discountCodes.length === 0 && (
            <p className="text-sm text-zinc-500 text-center py-4">
              No discount codes generated yet.
            </p>
          )}
        </>
      )}
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Admin</h1>
        <p className="mt-1 text-sm text-zinc-500">Manage store configuration and view analytics.</p>
      </div>

      <div className="flex flex-col gap-6">
        <ConfigSection />
        <GenerateDiscountSection />
        <StatsSection />
      </div>
    </div>
  );
}
