import React, { useState, useMemo } from 'react';
import { ArchivedReport, CompanyInfo, Customer } from '../types';
import { ArchiveBoxIcon, UserGroupIcon, ChevronDownIcon } from './IconComponents';
import ReportView from './SummaryView';

interface CustomerDocumentsViewProps {
    archivedReports: ArchivedReport[];
    companyInfo: CompanyInfo;
    customers: Customer[];
}

const CustomerDocumentsView: React.FC<CustomerDocumentsViewProps> = ({ archivedReports, companyInfo, customers }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedReport, setSelectedReport] = useState<ArchivedReport | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const toggleExpand = (id: string) => {
        setExpandedId(prev => (prev === id ? null : id));
    };


    const filteredReports = useMemo(() => {
        if (!searchTerm) return archivedReports;
        const lowercasedFilter = searchTerm.toLowerCase();
        return archivedReports.filter(report =>
            report.deviceInfo.serialNumber.toLowerCase().includes(lowercasedFilter) ||
            report.deviceInfo.inventoryNumber.toLowerCase().includes(lowercasedFilter)
        );
    }, [searchTerm, archivedReports]);
    
    const reportsByCustomer = useMemo(() => {
        return filteredReports.reduce((acc, report) => {
            const customerId = report.deviceInfo.customerId;
            (acc[customerId] = acc[customerId] || []).push(report);
            return acc;
        }, {} as Record<string, ArchivedReport[]>);
    }, [filteredReports]);

    const customerMap = useMemo(() => {
        return customers.reduce((acc, customer) => {
            acc[customer.id] = customer;
            return acc;
        }, {} as Record<string, Customer>);
    }, [customers]);

    if (selectedReport) {
        return (
            <ReportView 
                companyInfo={companyInfo}
                customers={customers}
                deviceInfo={selectedReport.deviceInfo}
                results={selectedReport.results}
                checklistItems={selectedReport.checklistItems}
                onBackToArchive={() => setSelectedReport(null)}
            />
        )
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
                <h1 className="text-3xl font-bold text-brand-black">Kundenunterlagen (Archiv)</h1>
                 <div className="flex-grow max-w-sm">
                    <input
                        type="text"
                        placeholder="Protokoll nach Serien- oder Inventarnr. suchen..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange"
                    />
                </div>
            </div>

            <div className="space-y-4">
                 {Object.keys(reportsByCustomer).length > 0 ? Object.keys(reportsByCustomer).map(customerId => {
                     const customer = customerMap[customerId];
                     const reports = reportsByCustomer[customerId];
                     if (!customer) return null;
                     const isExpanded = expandedId === customerId;
                     
                     return (
                         <div key={customerId} className="bg-white rounded-lg shadow-md overflow-hidden transition-all">
                             <div onClick={() => toggleExpand(customerId)} className="p-4 flex justify-between items-center cursor-pointer hover:bg-gray-50">
                                <h2 className="text-xl font-bold text-brand-black flex items-center gap-3">
                                    <UserGroupIcon className="w-6 h-6 text-brand-gray-dark" />
                                    {customer.name}
                                </h2>
                                 <ChevronDownIcon className={`w-6 h-6 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                            </div>
                            {isExpanded && (
                                <div className="px-6 pb-6 pt-2 border-t border-gray-200 animate-fade-in">
                                     <div className="space-y-3">
                                        {reports.map(report => (
                                            <div key={report.id} onClick={() => setSelectedReport(report)} className="p-4 border rounded-md bg-gray-50 hover:bg-orange-50 hover:border-brand-orange cursor-pointer transition-colors">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <p className="font-bold text-brand-black">{report.deviceInfo.manufacturer} {report.deviceInfo.model}</p>
                                                        <div className="flex items-center gap-3 mt-1">
                                                            <p className="text-sm text-gray-600">SN: {report.deviceInfo.serialNumber}</p>
                                                            {report.deviceInfo.reportNumber && (
                                                                <span className="text-xs font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded-full">Protokoll-Nr: {report.deviceInfo.reportNumber}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-sm font-semibold text-gray-700">{report.deviceInfo.location}</p>
                                                        <p className="text-xs text-gray-500">Geprüft am: {new Date(report.timestamp).toLocaleDateString('de-DE')}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                     </div>
                                </div>
                            )}
                         </div>
                     )
                 }) : (
                    <div className="text-center py-16 text-gray-500 bg-white rounded-lg shadow-md">
                        <ArchiveBoxIcon className="w-16 h-16 mx-auto text-gray-300 mb-4"/>
                        <h3 className="text-xl font-semibold">Archiv ist leer.</h3>
                        <p className="max-w-md mt-1 mx-auto">{searchTerm ? `Keine Protokolle für "${searchTerm}" gefunden.` : "Abgeschlossene Prüfungen werden automatisch hier gespeichert."}</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomerDocumentsView;