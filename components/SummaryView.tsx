import React, { useRef, useState, useEffect, useCallback } from 'react';
import jsPDF from 'jspdf';
import { DeviceInfo, ChecklistResult, ChecklistItemData, ChecklistStatus, CompanyInfo, Customer } from '../types';
import { STATUS_TO_LETTER } from '../constants';
import { generateReportSummary } from '../services/geminiService';
import { SparklesIcon, ArrowPathIcon } from './IconComponents';

interface ReportViewProps {
  deviceInfo: DeviceInfo;
  results: Record<string, ChecklistResult>;
  checklistItems: ChecklistItemData[];
  companyInfo: CompanyInfo;
  customers: Customer[];
  onStartNew?: () => void;
  onBackToArchive?: () => void;
}

const ReportView: React.FC<ReportViewProps> = ({ deviceInfo, results, checklistItems, companyInfo, customers, onStartNew, onBackToArchive }) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const handleGenerateSummary = useCallback(async () => {
    setIsLoadingSummary(true);
    setSummaryError(null);
    try {
        const summary = await generateReportSummary(deviceInfo, results, checklistItems);
        setAiSummary(summary);
    } catch (error) {
        console.error("Failed to generate AI summary:", error);
        setSummaryError("Zusammenfassung konnte nicht erstellt werden.");
    } finally {
        setIsLoadingSummary(false);
    }
  }, [deviceInfo, results, checklistItems]);

  useEffect(() => {
    handleGenerateSummary();
  }, [handleGenerateSummary]);

  
  const overallResult = Object.values(results).some((r: ChecklistResult) => r.status === ChecklistStatus.FAILED)
    ? 'Nicht Bestanden'
    : 'Bestanden';

  const customer = customers.find(c => c.id === deviceInfo.customerId);

  const handleDownloadPdf = () => {
    const element = reportRef.current;
    if (!element) return;
    
    // Hide buttons for PDF generation
    const actionButtons = document.getElementById('pdf-action-buttons');
    if (actionButtons) actionButtons.style.display = 'none';

    const pdf = new jsPDF('p', 'mm', 'a4');

    pdf.html(element, {
        callback: function (doc) {
            const pageCount = doc.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setTextColor(150);
                doc.text(
                    `Seite ${i} von ${pageCount}`,
                    doc.internal.pageSize.getWidth() / 2,
                    doc.internal.pageSize.getHeight() - 10,
                    { align: 'center' }
                );
            }
            doc.save(`Prüfprotokoll_${deviceInfo.serialNumber || 'unbekannt'}.pdf`);

            // Show buttons again
            if (actionButtons) actionButtons.style.display = 'flex';
        },
        margin: [15, 15, 15, 15],
        autoPaging: 'slice',
        width: 180, // A4 width (210mm) - 2 * 15mm margin
        windowWidth: 896, // Match the max-w-4xl (56rem * 16px) to prevent layout breaking
        html2canvas: {
            scale: 2,
            useCORS: true,
        }
    });
};

  const InfoPair: React.FC<{ label: string; value?: string | number | null }> = ({ label, value }) => (
    <div>
        <p className="text-[10px] text-gray-500">{label}</p>
        <p className="font-bold text-sm text-gray-900">{value || '-'}</p>
    </div>
  );

  const visibleChecklistItems = checklistItems.filter(item => results[item.id]?.status !== ChecklistStatus.NA);

  return (
    <div className="bg-gray-50 py-12">
        <div className="max-w-4xl mx-auto">
             <div className="shadow-lg">
                {/* The actual content to be converted to PDF */}
                <div ref={reportRef} className="bg-white pt-8 px-12 pb-12 font-sans">
                    {/* Header */}
                    <header className="flex justify-between items-start mb-8">
                        <div className="flex-1">
                           <p className="text-sm text-brand-gray-dark font-semibold">service-schulung-vertrieb</p>
                        </div>
                         <div className="flex-1 text-center">
                            <h2 className="text-xl font-bold text-gray-800">{deviceInfo.protocolName || 'Prüfprotokoll'}</h2>
                        </div>
                        <div className="flex-1 text-right text-xs text-gray-600 space-y-0.5">
                            <p className="font-bold text-sm">{companyInfo.name}</p>
                            <p>{companyInfo.address}</p>
                            <p>{companyInfo.email}</p>
                            <p>Tel: {companyInfo.phone || '-'}</p>
                        </div>
                    </header>
                    
                    {/* Info Grid */}
                    <section className="grid grid-cols-3 gap-x-12 gap-y-5">
                        {/* Column 1 */}
                        <div className="space-y-4">
                            <InfoPair label="Kunde" value={customer?.name} />
                            {customer && (
                                <div>
                                    <p className="text-[10px] text-gray-500">Anschrift</p>
                                    <p className="font-bold text-sm text-gray-900">{customer.street} {customer.houseNumber || ''}</p>
                                    <p className="font-bold text-sm text-gray-900">{customer.zip} {customer.city}</p>
                                </div>
                            )}
                            <InfoPair label="Standort" value={deviceInfo.location} />
                            <InfoPair label="Raum" value={deviceInfo.room} />
                            <InfoPair label="Protokoll-Nr." value={deviceInfo.reportNumber} />
                        </div>
                        {/* Column 2 */}
                        <div className="space-y-4">
                            <InfoPair label="Geräteart" value={deviceInfo.category} />
                            <InfoPair label="Gerätetyp" value={deviceInfo.model} />
                            <InfoPair label="Seriennummer" value={deviceInfo.serialNumber} />
                            <InfoPair label="Inventarnummer" value={deviceInfo.inventoryNumber} />
                            <InfoPair label="Softwarestand" value={deviceInfo.softwareVersion} />
                        </div>
                        {/* Column 3 */}
                        <div className="space-y-4">
                            <InfoPair label="Prüfer" value={deviceInfo.inspector} />
                            <InfoPair label="Prüfungsdatum" value={deviceInfo.testDate ? new Date(deviceInfo.testDate).toLocaleDateString('de-DE') : ''} />
                            <InfoPair label="Nächste Prüfung" value={deviceInfo.nextTestDate ? new Date(deviceInfo.nextTestDate).toLocaleDateString('de-DE') : ''} />
                            <InfoPair label="Prüfergebnis" value={overallResult} />
                        </div>
                    </section>
                    
                    <div className="border-b my-10"></div>
                     {/* Bemerkung */}
                     <section className="mb-10">
                        <InfoPair label="Bemerkung" value={deviceInfo.remarks} />
                    </section>

                    {/* AI Summary Section */}
                    <section className="mb-10">
                        <h3 className="text-sm font-semibold mb-3 text-gray-500 uppercase tracking-wider flex items-center gap-2">
                            <SparklesIcon className="w-4 h-4 text-brand-orange" />
                            KI-ZUSAMMENFASSUNG
                        </h3>
                        {isLoadingSummary && (
                            <div className="text-sm text-gray-500 italic animate-pulse">Zusammenfassung wird generiert...</div>
                        )}
                        {summaryError && (
                            <div className="text-sm text-red-600 p-3 bg-red-50 rounded-md">{summaryError}</div>
                        )}
                        {!isLoadingSummary && !summaryError && (
                            <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{aiSummary}</p>
                        )}
                    </section>

                    {/* Test Equipment */}
                    {deviceInfo.testEquipment && deviceInfo.testEquipment.length > 0 && (
                        <section className="mb-10">
                          <h3 className="text-sm font-semibold mb-3 text-gray-500 uppercase tracking-wider">MESSMITTEL</h3>
                          <div className="text-sm text-gray-800 space-y-1">
                              {deviceInfo.testEquipment.map((eq, index) => <p key={index}>{eq}</p>)}
                          </div>
                           <div className="border-b my-10"></div>
                        </section>
                    )}

                    {/* Detailed Results Table */}
                    <section>
                        <h3 className="text-sm font-semibold mb-4 text-gray-500 uppercase tracking-wider">PRÜFSCHRITTE</h3>
                      <table className="w-full text-sm">
                          <thead>
                              <tr className="border-b-2 border-gray-300">
                                  <th className="w-[40%] pb-2 font-semibold text-gray-600 uppercase tracking-wider text-xs text-left">Prüfschritt</th>
                                  <th className="w-[25%] pb-2 font-semibold text-gray-600 uppercase tracking-wider text-xs text-left">Grenzwerte</th>
                                  <th className="w-[15%] pb-2 font-semibold text-gray-600 uppercase tracking-wider text-xs text-left">Messwert</th>
                                  <th className="w-[20%] pb-2 font-semibold text-gray-600 uppercase tracking-wider text-xs text-center">Ergebnis</th>
                              </tr>
                          </thead>
                          <tbody>
                              {visibleChecklistItems.length > 0 ? visibleChecklistItems.map(item => {
                                  const result = results[item.id];
                                  if (!result) return null;
                                  
                                  const measurementText = result.measurement ? `${result.measurement.replace('.',',')} ${item.unit || ''}`.trim() : '-';
                                  const limitsText = item.hasMeasurement ? `${item.lowerLimit ?? 'N/A'} bis ${item.upperLimit ?? 'N/A'} ${item.unit || ''}`.trim() : '-';
                                  
                                  return (
                                      <tr key={item.id} className="border-b border-gray-200">
                                          <td className="py-3 pr-4 text-gray-800">{item.text}</td>
                                          <td className="py-3 pr-4 text-gray-600">{limitsText}</td>
                                          <td className="py-3 pr-4 text-gray-600">{measurementText}</td>
                                          <td className="py-3 font-bold text-center text-gray-800">{STATUS_TO_LETTER[result.status]}</td>
                                      </tr>
                                  )
                              }) : (
                                <tr>
                                    <td colSpan={4} className="text-center text-gray-500 py-8">
                                        Für dieses Protokoll wurden keine relevanten Prüfschritte erfasst.
                                    </td>
                                </tr>
                              )}
                          </tbody>
                      </table>
                    </section>

                     <footer className="mt-16 pt-8 border-t text-center text-xs text-gray-500">
                        <p>* B = Bestanden / N = nicht Bestanden</p>
                        <p className="mt-1">Dieses Dokument wurde automatisch erstellt und ist ohne Unterschrift gültig.</p>
                    </footer>
                </div>
            </div>

            {/* Action Buttons outside the PDF content */}
            <div id="pdf-action-buttons" className="mt-10 max-w-4xl mx-auto flex justify-between items-center flex-wrap gap-4">
              <div className="flex gap-4">
                  <button onClick={handleDownloadPdf} className="bg-brand-black hover:bg-brand-black/80 text-white font-bold py-2 px-6 rounded-md transition-colors">
                    PDF Herunterladen
                  </button>
                  <button onClick={handleGenerateSummary} disabled={isLoadingSummary} className="flex items-center gap-2 bg-white border border-gray-300 text-black font-bold py-2 px-4 rounded-md hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-wait">
                      <ArrowPathIcon className={`w-5 h-5 ${isLoadingSummary ? 'animate-spin' : ''}`} />
                      <span>{isLoadingSummary ? 'Generiere...' : 'Neu generieren'}</span>
                  </button>
              </div>

              {onStartNew && (
                   <button onClick={onStartNew} className="bg-brand-orange hover:bg-brand-orange-dark text-white font-bold py-2 px-6 rounded-md transition-colors">
                      Zurück zum Dashboard
                  </button>
              )}
              {onBackToArchive && (
                   <button onClick={onBackToArchive} className="bg-brand-orange hover:bg-brand-orange-dark text-white font-bold py-2 px-6 rounded-md transition-colors">
                      Zurück zum Archiv
                  </button>
              )}
            </div>
        </div>
    </div>
  );
};
export default ReportView;