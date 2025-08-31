import Papa from 'papaparse';
import * as XLSX from 'xlsx';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const downloadCSV = <T extends Record<string, any>>(data: T[], filename: string): void => {
    if (!data || data.length === 0) {
        alert("Keine Daten zum Exportieren vorhanden.");
        return;
    }
    // Using a semicolon as a delimiter to ensure compatibility with German Excel versions
    const csv = Papa.unparse(data, { delimiter: ';' });
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }); // Add BOM for Excel compatibility
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};


const handleFileUpload = <T>(
    file: File,
    onComplete: (data: T[]) => void,
    onError: (message: string) => void
): void => {
    const extension = file.name.split('.').pop()?.toLowerCase();

    if (extension === 'csv') {
        Papa.parse<T>(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                if (results.errors.length > 0) {
                    console.error("CSV Parsing Errors:", results.errors);
                    onError(`Fehler beim Parsen der CSV-Datei: ${results.errors[0].message}`);
                    return;
                }
                onComplete(results.data);
            },
            error: (error) => {
                console.error("CSV Parsing Error:", error);
                onError(error.message);
            }
        });
    } else if (extension === 'xls' || extension === 'xlsx') {
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = event.target?.result;
                if (!data) {
                    onError("Datei konnte nicht gelesen werden.");
                    return;
                }
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                if (!sheetName) {
                    onError("Kein Arbeitsblatt in der Excel-Datei gefunden.");
                    return;
                }
                const worksheet = workbook.Sheets[sheetName];
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const jsonData = XLSX.utils.sheet_to_json<any>(worksheet) as T[];
                onComplete(jsonData);
            } catch (e) {
                console.error("Excel Parsing Error:", e);
                if (e instanceof Error) {
                    onError(`Fehler beim Parsen der Excel-Datei: ${e.message}`);
                } else {
                     onError("Ein unbekannter Fehler ist beim Parsen der Excel-Datei aufgetreten.");
                }
            }
        };
        reader.onerror = () => {
            onError("Fehler beim Lesen der Datei.");
        };
        reader.readAsArrayBuffer(file);
    } else {
        onError("Bitte wählen Sie eine gültige CSV-, XLS- oder XLSX-Datei aus.");
    }
};

export { downloadCSV, handleFileUpload };