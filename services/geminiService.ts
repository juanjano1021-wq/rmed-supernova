import { GoogleGenAI } from "@google/genai";
import { ChecklistItemData, ChecklistResult, DeviceInfo } from './types';
import { STATUS_OPTIONS } from './constants';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Gets troubleshooting help for a failed check.
 * @param device The device being tested.
 * @param checkTitle The title of the failed check.
 * @param notes User notes about the failure.
 * @returns A string with troubleshooting suggestions.
 */
export const getTroubleshootingHelp = async (device: string, checkTitle: string, notes: string): Promise<string> => {
  const prompt = `
    Ich bin ein Servicetechniker und führe eine technische Überprüfung an einem Gerät durch.
    Gerät: ${device}
    Fehlerhafter Prüfpunkt: "${checkTitle}"
    Meine Beobachtungen/Notizen: "${notes || 'Keine spezifischen Notizen.'}"

    Bitte gib mir eine knappe, stichpunktartige Liste möglicher Ursachen und konkreter, einfach durchzuführender Lösungsansätze.
    Strukturiere die Antwort wie folgt:

    **Mögliche Ursachen:**
    - [Ursache 1]
    - [Ursache 2]
    - ...

    **Lösungsvorschläge:**
    - [Vorschlag 1]
    - [Vorschlag 2]
    - ...

    Sei präzise und professionell. Sprich mich direkt als Techniker an.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Es gab ein Problem bei der Kommunikation mit der KI. Bitte überprüfen Sie Ihre Verbindung und den API-Schlüssel.";
  }
};


/**
 * Generates a professional summary for the inspection report.
 * @param deviceInfo Information about the inspected device.
 * @param results The results of the checklist.
 * @param items The checklist item definitions.
 * @returns A narrative summary of the inspection.
 */
export const generateReportSummary = async (
    deviceInfo: DeviceInfo, 
    results: Record<string, ChecklistResult>,
    items: ChecklistItemData[]
): Promise<string> => {

  const failedChecks = items
    .filter(item => results[item.id]?.status === 'FAILED')
    .map(item => `- ${item.text}: ${results[item.id].notes || 'Keine Details angegeben.'}`)
    .join('\n');

  const overallStatus = failedChecks.length > 0 ? 'NICHT BESTANDEN' : 'BESTANDEN';

  const prompt = `
    Erstelle eine professionelle, narrative Zusammenfassung für ein Prüfprotokoll einer technischen Überprüfung (z.B. STK, MTK, DGUV V3).
    Die Zusammenfassung sollte in einem formellen, sachlichen Ton verfasst sein.

    **Geräteinformationen:**
    - Geräteart: ${deviceInfo.category}
    - Hersteller: ${deviceInfo.manufacturer}
    - Modell: ${deviceInfo.model}
    - Seriennummer: ${deviceInfo.serialNumber}
    - Standort: ${deviceInfo.location}
    - Raum: ${deviceInfo.room}

    **Prüfungsergebnis:**
    - Gesamtbewertung: ${overallStatus}
    ${failedChecks.length > 0 ? `
    **Festgestellte Mängel:**
    ${failedChecks}
    ` : ''}

    **Anweisungen:**
    Formuliere basierend auf den obigen Daten eine kurze, fließtextbasierte Zusammenfassung.
    Beginne mit "Die Prüfung des Geräts...".
    Wenn die Prüfung bestanden wurde, schließe mit einer positiven Feststellung.
    Wenn Mängel festgestellt wurden, erwähne diese klar und schließe mit der Empfehlung, dass das Gerät vor der weiteren Verwendung instand gesetzt werden muss.
  `;
    
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.5,
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Es gab ein Problem beim Erstellen der KI-Zusammenfassung.";
  }
};