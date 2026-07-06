import api from "./axios";

// Reports return a real binary file (CSV text or .xlsx buffer) with
// Content-Disposition: attachment — not a JSON body — so this needs
// responseType: 'blob' and a manual download trigger, unlike every other
// mutation in this app which just returns JSON.
export async function downloadReport(config, params, format) {
  try {
    const response = await api.get(config.endpoint, {
      params: { ...params, export: format },
      responseType: "blob",
    });

    const extension = format === "excel" ? "xlsx" : "csv";
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${config.key}-report.${extension}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    // If the backend actually failed, the "blob" received is really a JSON
    // error body — axios doesn't know that ahead of time given
    // responseType: 'blob', so it needs to be read back out as text here
    // to surface the real error message instead of a silent broken download.
    if (error.response?.data instanceof Blob) {
      const text = await error.response.data.text();
      try {
        const parsed = JSON.parse(text);
        throw new Error(parsed.message || "Export failed.");
      } catch {
        throw new Error("Export failed.");
      }
    }
    throw error;
  }
}