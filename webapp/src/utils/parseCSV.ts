import Papa from 'papaparse';

export const parseCSV = (
  file: File,
  columns: number,
  formatter: (data: any) => any,
  callback: (result: any) => any,
  hasHeader = false,
) => {
  const reader = new FileReader();
  const bulkFromCSV: any[] = [];
  reader.onload = function (event) {
    const contents = event.target.result;
    const results = Papa.parse(contents, {});

    for (let i = (hasHeader ? 1 : 0); i < results.data.length; i++) { // skip header line
      const row = results.data[i];
      if (row.length < columns || !row.join('').length) continue; // skip lines with insufficient data
      const item = formatter(row);
      item && bulkFromCSV.push(item);
    }

    if (callback) {
      callback(bulkFromCSV);
    }
  };
  reader.readAsText(file);
}
